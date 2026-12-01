const request = require('supertest');
const { setupTestDb, makeSpot } = require('./helpers');

const CITY = 'Fort Smith, AR';
const aiResponse = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
});
const valid = { city: CITY, date: '2026-12-01', start: '09:00', end: '17:00', interests: ['outdoors'] };

describe('POST /itinerary/build', () => {
    const ctx = setupTestDb();

    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    test('sends the city catalog and schedule to the AI service', async () => {
        await ctx.db.collection('spots').insertMany([
            makeSpot({ id: 'park', city: CITY, tags: ['outdoors'], lat: 35.38, lng: -94.4 }),
            makeSpot({ id: 'other-city', city: 'Tulsa, OK' }),
        ]);
        const result = { source: 'rules', stops: [] };
        const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse(result));
        const res = await request(ctx.app).post('/api/v1/itinerary/build').send(valid);

        expect(res.status).toBe(200);
        expect(res.body).toEqual(result);
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('http://127.0.0.1:8000/itinerary');
        expect(JSON.parse(options.body)).toEqual({
            start: '09:00',
            end: '17:00',
            interests: ['outdoors'],
            spots: [{
                id: 'park', title: 'Test Spot', description: 'A test spot', tags: ['outdoors'],
                lat: 35.38, lng: -94.4, address: '1 Main St', banner: null,
            }],
        });
    });

    test.each([
        ['missing city', { ...valid, city: ' ' }],
        ['bad time format', { ...valid, start: '9am' }],
        ['end before start', { ...valid, start: '17:00', end: '09:00' }],
        ['non-string interests', { ...valid, interests: [1] }],
    ])('rejects %s', async (_, body) => {
        const fetchMock = jest.spyOn(global, 'fetch');
        const res = await request(ctx.app).post('/api/v1/itinerary/build').send(body);

        expect(res.status).toBe(400);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    test('passes through validation errors from the AI service', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse({ error: 'Spot ids must be unique' }, 400));
        const res = await request(ctx.app).post('/api/v1/itinerary/build').send(valid);

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'Spot ids must be unique' });
    });

    test('returns 503 when the AI service is unavailable', async () => {
        jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
        const res = await request(ctx.app).post('/api/v1/itinerary/build').send(valid);

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ error: 'AI itinerary is unavailable.' });
    });
});
