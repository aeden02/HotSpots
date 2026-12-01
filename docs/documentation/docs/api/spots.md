# Spots — `/api/v1/spots`

| Method & path | Access | What it does |
|---|---|---|
| `GET /spots/getCities` | Anyone | Lists every city. |
| `GET /spots/getCityById/:id` | Anyone | Returns one city by its database ID. |
| `GET /spots/getSpotsByCity/:city` | Anyone | Lists every spot in a city. |
| `POST /spots/getSpotsByCategory` | Anyone | Spots in a city with a given category. Send `{ city, category }`. |
| `GET /spots/getSpot/:slug` | Anyone | Returns one spot. If you're logged in, also records it as recently viewed. |
| `GET /spots/searchSpots?query=…&city=…` | Anyone | AI search (same idea as [Rank](rank.md)). |
| `POST /spots/createSpot` | Logged in | Adds a new spot to your home city. |
| `PATCH /spots/updatePost` | Logged in, creator only | Changes a spot you created. |
| `DELETE /spots/deletePost/:slug` | Logged in, creator only | Deletes a spot you created. |
| `POST /spots/addReview` | Logged in | Adds a written review. Send `{ slug, review }`. |
| `POST /spots/seedCity` | Anyone | Fills an empty city with real places from OpenStreetMap. Send `{ city }`. |

## Recently viewed

Each time a logged-in user opens a spot, that spot moves to the front of their `recentlyViewed` list. The list keeps only the 5 most recent spots, with no repeats.

## Creating a spot

Send `{ title, description, banner, category, address, lat, lng, tags }`. Only `title` is required.

- The spot always goes in **your home city**, the one you picked when you signed up.
- The server makes the slug from the title.
- **Coordinates:** the itinerary planner needs a location for every spot. If you send `lat` and `lng`, they must be valid numbers. If you leave them out, the server tries to look up the address on OpenStreetMap, only accepting results inside your city. If it can't find the address, the spot is still created, just without coordinates.

## Changing or deleting a spot

Only the person who created a spot can change or delete it. Spots that came from OpenStreetMap have no creator, so nobody can edit them through these routes.

- **Update:** send `slug` plus only the fields you want to change. If you change the address or coordinates, the location is looked up again the same way as when creating.
- **Delete:** removes the spot, removes it from its city's list, and removes it from every user's bookmarks and recently viewed lists.

## Filling a city with spots

New cities start empty. To fill them, the server asks OpenStreetMap, a free public map of the world, for real places:

1. It finds the city's area on the map using a service called **Nominatim**.
2. It asks a service called **Overpass** for places in that area, such as restaurants, parks, museums and theaters. Public Overpass servers are often busy, so it tries three different ones in turn.
3. It shuffles the results and keeps 20, preferring ones that have a street address.
4. Each one becomes a spot with a title, a generated description, tags, an address and coordinates.

A city is only filled once. If it already has spots, or is being filled right now, the request is turned down with a `409`.
