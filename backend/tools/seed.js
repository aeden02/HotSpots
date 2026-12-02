//sets up a fresh HotSpots database: city, two demo accounts, and city's spots from OSM. 
//safe to run more than once; skips if already exisits. 
//run: docker compose exec backend node tools/seed.js
require('dotenv').config();
const bcrypt = require('bcrypt');
const { MongoClient } = require('mongodb');
const { seedCity } = require('../routes/spots');

const CITY = 'Fort Smith, AR';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'HotSpots2026!';
const DEMO_ACCOUNTS = [
    { username: 'demo', email: 'demo@hotspots.test', isAdmin: false },
    //{ username: 'admin', email: 'admin@hotspots.test', isAdmin: true }, - was not able to add admin acct b/c of time. 
];

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const db = client.db('hotspots');

    // 1. The city (the same "add it only if missing" update createAccount uses).
    await db.collection('cities').updateOne({ name: CITY }, { $setOnInsert: { name: CITY, spots: [] } }, { upsert: true });

    // 2. Demo accounts, with the same fields createAccount saves.
    for (const account of DEMO_ACCOUNTS) {
        if (await db.collection('users').findOne({ email: account.email })) {
            console.log(`${account.email} already exists.`);
            continue;
        }
        await db.collection('users').insertOne({
            ...account,
            city: CITY,
            bookmarks: [],
            recentlyViewed: [],
            password: await bcrypt.hash(DEMO_PASSWORD, 10),
        });
        console.log(`Created ${account.isAdmin ? 'admin' : 'member'} account ${account.email}.`);
    }

    // 3. The city's spots from OpenStreetMap (seedCity skips a city that already has spots).
    const ids = await seedCity(db, CITY);
    console.log(ids ? `Added ${ids.length} spots to ${CITY}.` : `${CITY} already has spots.`);

    await client.close();
}

main().catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exit(1);
});