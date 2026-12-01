// Looks up { lat, lng } for an address with OpenStreetMap's Nominatim. Returns null if not found.
// Usage from the CLI: node tools/geocode.js [--apply]
//   Fills lat/lng for every spot that has an address but no coordinates.
//   Without --apply it only prints what it would change.

async function search(params) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ ...params, format: 'json', limit: '1' })}`, {
            headers: { 'User-Agent': 'HotSpots-class-project/1.0' },
            signal: AbortSignal.timeout(5000),
        });
        return res.ok ? (await res.json())[0] : undefined;
    } catch {
        return undefined;
    }
}

// City bounding boxes, cached so each city is looked up once.
const cityBoxes = new Map();

async function geocode(address, city) {
    if (typeof address !== 'string' || !address.trim() || !city) return null;
    if (!cityBoxes.has(city)) {
        const box = (await search({ q: city }))?.boundingbox; // [south, north, west, east]
        if (!box) return null;
        cityBoxes.set(city, [box[2], box[1], box[3], box[0]].join(','));
    }
    const q = address.toLowerCase().includes(city.split(',')[0].toLowerCase()) ? address : `${address}, ${city}`;
    // bounded=1 keeps results inside the city, so junk addresses come back empty instead of far away.
    const place = await search({ q, viewbox: cityBoxes.get(city), bounded: '1' });
    return place ? { lat: Number(place.lat), lng: Number(place.lon) } : null;
}

const isCoordinate = (lat, lng) => typeof lat === 'number' && typeof lng === 'number'
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

module.exports = { geocode, isCoordinate };

if (require.main === module) {
    require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
    const { MongoClient } = require('mongodb');
    (async () => {
        const apply = process.argv.includes('--apply');
        const client = await new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017').connect();
        const spots = client.db('hotspots').collection('spots');
        for (const spot of await spots.find({}).toArray()) {
            if (isCoordinate(spot.lat, spot.lng)) continue;
            const found = await geocode(spot.address, spot.city);
            console.log(`${found ? 'FOUND  ' : 'MISSING'} ${spot.title} | ${spot.address ?? '(no address)'}${found ? ` -> ${found.lat}, ${found.lng}` : ''}`);
            if (found && apply) await spots.updateOne({ _id: spot._id }, { $set: found });
            await new Promise(resolve => setTimeout(resolve, 1100)); // Nominatim allows 1 request/second
        }
        if (!apply) console.log('\nDry run. Re-run with --apply to save.');
        await client.close();
    })();
}
