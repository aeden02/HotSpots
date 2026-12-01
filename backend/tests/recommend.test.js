const request = require('supertest');
const { setupTestDb, makeSpot, insertUser, loginAs } = require('./helpers');

jest.mock('../tools/osmSpots', () => jest.fn(async () => []));

const CITY = 'Fort Smith, AR';
const aiResponse = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('recommend routes', () => {
    const ctx = setupTestDb();

    beforeEach(async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        await ctx.db.collection('spots').insertMany([
            makeSpot({ id: 'library', title: 'Library', description: 'quiet books', tags: ['education'] }),
            makeSpot({ id: 'bookstore', title: 'Bookstore', description: 'used books', tags: ['shopping', 'education'] }),
            makeSpot({ id: 'bar', title: 'Bar', description: 'loud drinks', tags: ['nightlife'] }),
            makeSpot({ id: 'tulsa-cafe', title: 'Cafe', description: 'quiet', city: 'Tulsa, OK' }),
        ]);
    });

    afterEach(() => jest.restoreAllMocks());

    describe('GET /recommend/similar/:slug', () => {
        test('sends the spot\'s text and tags with the other spots in its city', async () => {
            const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse({ matches: [] }));
            await request(ctx.app).get('/api/v1/recommend/similar/library');

            const [url, options] = fetchMock.mock.calls[0];
            expect(url).toBe('http://127.0.0.1:8000/recommend');
            const sent = JSON.parse(options.body);
            expect(sent.query).toBe('Library quiet books');
            expect(sent.tags).toEqual(['education']);
            expect(sent.spots.map(s => s.id).sort()).toEqual(['bar', 'bookstore']);
            expect(sent.spots[0]).toHaveProperty('tags');
        });

        test('returns full spots in the AI order and drops unknown ids', async () => {
            jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse({ matches: [{ id: 'ghost', score: 0.9 }, { id: 'bookstore', score: 0.7 }] }));
            const res = await request(ctx.app).get('/api/v1/recommend/similar/library');
            expect(res.status).toBe(200);
            expect(res.body.map(s => [s.id, s.score])).toEqual([['bookstore', 0.7]]);
            expect(res.body[0]).toMatchObject({ title: 'Bookstore', city: CITY });
        });

        test('returns 404 for an unknown spot', async () => {
            const fetchMock = jest.spyOn(global, 'fetch');
            const res = await request(ctx.app).get('/api/v1/recommend/similar/nope');
            expect(res.status).toBe(404);
            expect(fetchMock).not.toHaveBeenCalled();
        });

        test('returns 503 when the AI server fails', async () => {
            jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
            const res = await request(ctx.app).get('/api/v1/recommend/similar/library');
            expect(res.status).toBe(503);
            expect(res.body).toEqual({ error: 'AI recommendations are unavailable.' });
        });
    });

    describe('GET /recommend/forYou', () => {
        test('requires login', async () => {
            const res = await request(ctx.app).get('/api/v1/recommend/forYou');
            expect(res.status).toBe(401);
        });

        test('builds the query from bookmarks and recently viewed spots and excludes them from results', async () => {
            const agent = await loginAs(ctx.app, await insertUser(ctx.db, { bookmarks: ['library'], recentlyViewed: ['bar', 'library'] }));
            const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse({ matches: [{ id: 'bookstore', score: 0.8 }] }));
            const res = await agent.get('/api/v1/recommend/forYou');

            const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
            expect(sent.query.split(' ').sort()).toEqual(['Bar', 'Library', 'books', 'drinks', 'loud', 'quiet']);
            expect(sent.tags.sort()).toEqual(['education', 'nightlife']);
            expect(sent.spots.map(s => s.id)).toEqual(['bookstore']);
            expect(res.status).toBe(200);
            expect(res.body.map(s => s.id)).toEqual(['bookstore']);
        });

        test('returns an empty list without calling the AI when there are no bookmarks or recent views', async () => {
            const agent = await loginAs(ctx.app, await insertUser(ctx.db));
            const fetchMock = jest.spyOn(global, 'fetch');
            const res = await agent.get('/api/v1/recommend/forYou');
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
            expect(fetchMock).not.toHaveBeenCalled();
        });
    });
});
