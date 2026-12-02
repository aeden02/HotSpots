const express = require('express');
const { ObjectId } = require('mongodb');
const crypto = require('crypto');
const getOsmSpots = require('../tools/osmSpots');
const { geocode, isCoordinate } = require('../tools/geocode');

// Itineraries need coordinates: reject bad ones, and look them up from the address when missing.
async function resolveCoordinates(lat, lng, address, city) {
    if (lat === undefined && lng === undefined) return (await geocode(address, city)) ?? {};
    return isCoordinate(lat, lng) ? { lat, lng } : null;
}

// Accepts an ISO 8601 date-time string (e.g. "2026-12-05T19:00:00Z"); returns a Date or null.
function parseDateTime(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

const SLUG_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';

function makeSlug(title) {
    const base = title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'spot';
    let suffix = '';
    for (let i = 0; i < 6; i++) suffix += SLUG_CHARS[crypto.randomInt(SLUG_CHARS.length)];
    return `${base}-${suffix}`;
}

async function seedCity(db, cityName) {
    const cities = db.collection('cities');
    const city = await cities.findOneAndUpdate({ name: cityName, spots: { $size: 0 }, seeding: { $ne: true } },{ $set: { seeding: true } });
    if (!city) return null;
    try {
        const osmSpots = await getOsmSpots(city.name);
        const docs = osmSpots.map(s => ({ id: makeSlug(s.title), ...s, city: city.name, createdBy: null, ratings: [], reviews: [], events: [] }));
        if (docs.length) await db.collection('spots').insertMany(docs);
        await cities.updateOne({ _id: city._id }, { $push: { spots: { $each: docs.map(d => d.id) } } });
        return docs.map(d => d.id);
    } finally {
        await cities.updateOne({ _id: city._id }, { $unset: { seeding: '' } });
    }
}

module.exports = (db) => {
    const router = express.Router();

    router.post('/seedCity', async (req, res) => {
        const { city } = req.body;
        if (typeof city !== 'string' || !city.trim()) return res.status(400).json({ error: 'City is required.' });
        const existing = await db.collection('cities').findOne({ name: city });
        if (!existing) return res.status(404).json({ error: 'City not found.' });
        try {
            const ids = await seedCity(db, city);
            if (!ids) return res.status(409).json({ error: 'City already has spots.' });
            res.status(201).json({ message: `Added ${ids.length} spots.`, ids });
        } catch (err) {
            res.status(502).json({ error: err.message });
        }
    });

    router.get('/getSpot/:slug', async (req, res) => {
        const spot = await db.collection('spots').findOne({ id: req.params.slug });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        if (req.session.userId) {
            await db.collection('users').updateOne({ _id: new ObjectId(req.session.userId) }, [{$set: {recentlyViewed: {$slice: [{ $concatArrays: [[spot.id], { $filter: { input: { $ifNull: ['$recentlyViewed', []] }, cond: { $ne: ['$$this', spot.id] } } }] }, 5]}}}]);
        }
        res.json(spot);
    });

    router.post('/addReview', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const { slug, review } = req.body ?? {};
        if (typeof slug !== 'string' || !slug.trim()) return res.status(400).json({ error: 'Spot slug is required.' });
        if (typeof review !== 'string' || !review.trim()) return res.status(400).json({ error: 'Review is required.' });
        const spot = await db.collection('spots').findOne({ id: slug });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        const user = await db.collection('users').findOne({ _id: new ObjectId(req.session.userId) });
        if (!user) return res.status(401).json({ error: 'Not logged in.' });
        const reviewEntry = {
            review: review.trim(),
            userId: user._id,
            author: user.username,
            createdAt: new Date(),
        };
        await db.collection('spots').updateOne({ _id: spot._id }, { $push: { reviews: reviewEntry } });
        res.status(201).json({ message: 'Review added.', review: reviewEntry });
    });

    router.post('/addEvent', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const { slug, title, description } = req.body ?? {};
        if (typeof slug !== 'string' || !slug.trim()) return res.status(400).json({ error: 'Spot slug is required.' });
        if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Event title is required.' });
        if (description !== undefined && typeof description !== 'string') return res.status(400).json({ error: 'Description must be a string.' });
        const start = parseDateTime(req.body.start);
        const end = parseDateTime(req.body.end);
        if (!start || !end) return res.status(400).json({ error: 'Start and end must be valid date-times.' });
        if (end <= start) return res.status(400).json({ error: 'End must be after start.' });
        const event = { _id: new ObjectId(), title: title.trim(), description: description?.trim() ?? '', start, end, createdBy: new ObjectId(req.session.userId), createdAt: new Date() };
        // Only push if no existing event on this spot overlaps [start, end). Back-to-back events (one ends as the next starts) are fine.
        // The check and the push are one atomic update, so two requests at once can't both slip in.
        const overlap = { $elemMatch: { start: { $lt: end }, end: { $gt: start } } };
        const { matchedCount } = await db.collection('spots').updateOne({ id: slug, events: { $not: overlap } }, { $push: { events: event } });
        if (!matchedCount) {
            if (!(await db.collection('spots').countDocuments({ id: slug }, { limit: 1 }))) return res.status(404).json({ error: 'Spot not found.' });
            return res.status(409).json({ error: 'This spot already has an event during that time.' });
        }
        res.status(201).json({ message: 'Event added.', event: { ...event, slug } });
    });

    // The event's creator or the spot's creator can delete it.
    router.delete('/deleteEvent/:slug/:eventId', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        if (!ObjectId.isValid(req.params.eventId)) return res.status(404).json({ error: 'Event not found.' });
        const eventId = new ObjectId(req.params.eventId);
        const spot = await db.collection('spots').findOne({ id: req.params.slug }, { projection: { createdBy: 1, events: { $elemMatch: { _id: eventId } } } });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        const event = spot.events?.[0];
        if (!event) return res.status(404).json({ error: 'Event not found.' });
        const userId = req.session.userId;
        if (event.createdBy?.toString() !== userId && spot.createdBy?.toString() !== userId) {
            return res.status(403).json({ error: 'You can only delete events you created or events on spots you posted.' });
        }
        await db.collection('spots').updateOne({ _id: spot._id }, { $pull: { events: { _id: eventId } } });
        res.json({ message: 'Event deleted.' });
    });

    // One aggregation on the server: skip spots without events, unwind, tag each event with its spot slug, soonest first.
    router.get('/getAllEvents', async (req, res) => {
        const events = await db.collection('spots').aggregate([
            { $match: { 'events.0': { $exists: true } } },
            { $project: { _id: 0, id: 1, events: 1 } },
            { $unwind: '$events' },
            { $replaceRoot: { newRoot: { $mergeObjects: ['$events', { slug: '$id' }] } } },
            { $sort: { start: 1, _id: 1 } },
        ]).toArray();
        res.json(events);
    });

    router.get('/getSpotsByCity/:city', async (req, res) => {
        const spots = await db.collection('spots').find({ city: req.params.city }).toArray();
        res.json(spots);
    });

    router.post('/getSpotsByCategory', async (req, res) => {
        const { category, city } = req.body ?? {};
        if (typeof category !== 'string' || !category.trim() || typeof city !== 'string' || !city.trim()) {
            return res.status(400).json({ error: 'Category and city are required.' });
        }
        const spots = await db.collection('spots').find({ city, category }).toArray();
        res.json(spots);
    });

    router.post('/createSpot', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const { title, description, banner, category, address, lat, lng } = req.body;
        const tags = Array.isArray(req.body.tags) ? req.body.tags : [];
        if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required.' });
        const user = await db.collection('users').findOne({ _id: new ObjectId(req.session.userId) });
        const cities = db.collection('cities');
        const city = await cities.findOne({ name: user.city });
        if (!city) return res.status(403).json({ error: 'Your city is not a registered city.' });
        const coords = await resolveCoordinates(lat, lng, address, city.name);
        if (!coords) return res.status(400).json({ error: 'lat and lng must be valid numbers.' });
        const id = makeSlug(title);
        await db.collection('spots').insertOne({id,title,description,banner,category,address,...coords,tags,city: city.name,createdBy: user._id,ratings: [],reviews: [],events: []});
        await cities.updateOne({ _id: city._id }, { $push: { spots: id } });
        res.status(201).json({ message: 'Spot created.', id });
    });

    router.patch('/updatePost', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const body = req.body ?? {};
        if (typeof body.slug !== 'string' || !body.slug.trim()) return res.status(400).json({ error: 'Spot slug is required.' });
        const spot = await db.collection('spots').findOne({ id: body.slug });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        if (!spot.createdBy || spot.createdBy.toString() !== req.session.userId) return res.status(403).json({ error: 'You can only change spots you posted.' });
        const updates = {};
        for (const field of ['title', 'description', 'banner', 'category', 'address', 'lat', 'lng']) {
            if (body[field] !== undefined) updates[field] = body[field];
        }
        if (body.tags !== undefined) {
            if (!Array.isArray(body.tags)) return res.status(400).json({ error: 'Tags must be an array.' });
            updates.tags = body.tags;
        }
        if ('title' in updates && (typeof updates.title !== 'string' || !updates.title.trim())) {
            return res.status(400).json({ error: 'Title cannot be empty.' });
        }
        if (!Object.keys(updates).length) return res.status(400).json({ error: 'Nothing to update.' });
        if ('lat' in updates || 'lng' in updates || 'address' in updates) {
            const coords = await resolveCoordinates(updates.lat, updates.lng, updates.address, spot.city);
            if (!coords) return res.status(400).json({ error: 'lat and lng must be valid numbers.' });
            Object.assign(updates, coords);
        }
        await db.collection('spots').updateOne({ _id: spot._id }, { $set: updates });
        res.json({ message: 'Spot updated.', spot: { ...spot, ...updates } });
    });

    router.delete('/deletePost/:slug', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const spot = await db.collection('spots').findOne({ id: req.params.slug });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        if (!spot.createdBy || spot.createdBy.toString() !== req.session.userId) return res.status(403).json({ error: 'You can only change spots you posted.' });
        await db.collection('spots').deleteOne({ _id: spot._id });
        await db.collection('cities').updateOne({ name: spot.city }, { $pull: { spots: spot.id } });
        await db.collection('users').updateMany({}, { $pull: { bookmarks: spot.id, recentlyViewed: spot.id } });
        res.json({ message: 'Spot deleted.' });
    });

    router.get('/getCities', async (req, res) => {
        const cities = await db.collection('cities').find({}).toArray();
        res.json(cities);
    });

    router.get('/getCityById/:id', async (req, res) => {
        if (!ObjectId.isValid(req.params.id)) return res.status(404).json({ error: 'City not found.' });
        const city = await db.collection('cities').findOne({ _id: new ObjectId(req.params.id) });
        if (!city) return res.status(404).json({ error: 'City not found.' });
        res.json(city);
    });

    router.get('/searchSpots', async (req,res) => {
        const { query, city } = req.query;
        if (!query || !city) return res.status(400).json({ error: 'Query and city are required.' });
        const spots = await db.collection('spots').find({city}).toArray();
        const aiUrl = process.env.AI_URL || "http://127.0.0.1:8000";
        const rankedSpots = await fetch(`${aiUrl}/rank`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ query, spots: spots.map(({ id, title, description }) => ({ id, title, description })) })});
        if (!rankedSpots.ok) return res.status(500).json({ error: 'Failed to rank spots.' });
        const {matches} = await rankedSpots.json();
        const spotsById = new Map(spots.map(spot => [spot.id, spot]));
        res.json(matches.map( ({id,score}) => ({...spotsById.get(id), score}) ));
    });

    return router;
};

module.exports.seedCity = seedCity;