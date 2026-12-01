const express = require('express');
const { ObjectId } = require('mongodb');

// In Docker Compose, AI_URL points at the ai container (http://ai:8000).
const RECOMMEND_URL = `${(process.env.AI_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')}/recommend`;

module.exports = (db) => {
    const router = express.Router();

    // "Similar spots": other spots in the same city that resemble this one.
    router.get('/similar/:slug', async (req, res) => {
        const spot = await db.collection('spots').findOne({ id: req.params.slug });
        if (!spot) return res.status(404).json({ error: 'Spot not found.' });
        const candidates = await db.collection('spots').find({ city: spot.city, id: { $ne: spot.id } }).toArray();
        const query = [spot.title, spot.description].filter(Boolean).join(' ');
        if (!candidates.length || !query.trim()) return res.json([]);

        let matches;
        try {
            const response = await fetch(RECOMMEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query,
                    tags: spot.tags ?? [],
                    spots: candidates.map(({ id, title, description, tags }) => ({ id, title, description, tags: tags ?? [] })),
                }),
                signal: AbortSignal.timeout(10000),
            });
            if (!response.ok) throw new Error(`Recommender responded with ${response.status}`);
            ({ matches } = await response.json());
        } catch (err) {
            console.error('AI recommender unavailable:', err.message);
            return res.status(503).json({ error: 'AI recommendations are unavailable.' });
        }

        const spotsById = new Map(candidates.map(s => [s.id, s]));
        res.json(matches.filter(({ id }) => spotsById.has(id)).map(({ id, score }) => ({ ...spotsById.get(id), score })));
    });

    // "Recommended for you": spots in the user's city like the ones they bookmarked or recently viewed.
    router.get('/forYou', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in.' });
        const user = await db.collection('users').findOne({ _id: new ObjectId(req.session.userId) });
        if (!user) return res.status(404).json({ error: 'User not found.' });

        const seenIds = [...new Set([...(user.bookmarks ?? []), ...(user.recentlyViewed ?? [])])];
        const seen = seenIds.length ? await db.collection('spots').find({ id: { $in: seenIds } }).toArray() : [];
        const tags = [...new Set(seen.flatMap(s => s.tags ?? []))];
        const query = seen.map(s => [s.title, s.description].filter(Boolean).join(' ')).join(' ');
        const candidates = await db.collection('spots').find({ city: user.city, id: { $nin: seenIds } }).toArray();
        if (!candidates.length || !query.trim()) return res.json([]);

        let matches;
        try {
            const response = await fetch(RECOMMEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query,
                    tags,
                    spots: candidates.map(({ id, title, description, tags }) => ({ id, title, description, tags: tags ?? [] })),
                }),
                signal: AbortSignal.timeout(10000),
            });
            if (!response.ok) throw new Error(`Recommender responded with ${response.status}`);
            ({ matches } = await response.json());
        } catch (err) {
            console.error('AI recommender unavailable:', err.message);
            return res.status(503).json({ error: 'AI recommendations are unavailable.' });
        }

        const spotsById = new Map(candidates.map(s => [s.id, s]));
        res.json(matches.filter(({ id }) => spotsById.has(id)).map(({ id, score }) => ({ ...spotsById.get(id), score })));
    });

    return router;
};
