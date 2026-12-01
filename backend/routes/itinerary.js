const express = require('express');

const AI_URL = (process.env.AI_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

module.exports = (db) => {
    const router = express.Router();

    router.post('/build', async (req, res) => {
        const { city, start, end, interests = [] } = req.body ?? {};
        if (typeof city !== 'string' || !city.trim()) return res.status(400).json({ error: 'City is required.' });
        if (!TIME.test(start ?? '') || !TIME.test(end ?? '')) return res.status(400).json({ error: 'Start and end times must use HH:MM.' });
        if (end <= start) return res.status(400).json({ error: 'End time must be after start time.' });
        if (!Array.isArray(interests) || interests.some(tag => typeof tag !== 'string')) return res.status(400).json({ error: 'Interests must be an array of strings.' });

        const spots = (await db.collection('spots').find({ city }).toArray()).map(({ id, title, description, tags, lat, lng, address, banner }) => ({ id, title, description, tags, lat, lng, address, banner }));

        try {
            const response = await fetch(`${AI_URL}/itinerary`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ start, end, interests, spots }),
                signal: AbortSignal.timeout(22000),
            });
            const body = await response.json();
            if (response.status === 400) return res.status(400).json(body);
            if (!response.ok) throw new Error(`AI itinerary service responded with ${response.status}`);
            res.json(body);
        } catch (err) {
            console.error('AI itinerary unavailable:', err.message);
            res.status(503).json({ error: 'AI itinerary is unavailable.' });
        }
    });

    return router;
};
