# Backend API

The backend is an Express server that sits between the website and the database. The website sends it requests, it reads or changes data in MongoDB, and it sends back JSON.

## The basics

**Every address starts with `/api/v1/`.** Each file in `backend/routes/` becomes one group of addresses, named after the file. For example, `users.js` handles everything under `/api/v1/users/`. Adding a new file to the folder adds a new group automatically.

**Logging in uses a cookie.** When you log in, the server remembers who you are and gives your browser a cookie. The browser sends it back with every request, so later requests know who is asking. The cookie lasts 7 days.

**There are three levels of access:**

| Level | Who | What happens if you don't qualify |
|---|---|---|
| Anyone | No login needed | — |
| Logged in | Any signed-in user | `401 Not logged in.` |
| Admin | Users with `isAdmin: true` | `403 Admins only.` |

**Errors always look the same:** `{ "error": "A short message" }`. The status codes mean:

| Code | Meaning |
|---|---|
| `400` | Something in your request is missing or wrong |
| `401` | You need to log in (or your login details were wrong) |
| `403` | You're logged in, but not allowed to do this |
| `404` | The thing you asked for doesn't exist |
| `409` | Conflicts with something that already exists |
| `502` / `503` | An outside service (map data or AI) failed or was too slow |

**Cities are matched by exact name.** Wherever a route takes a `city`, it must match the stored name exactly, such as `"Fort Smith, AR"`. A slightly different spelling won't cause an error. You'll just get no results.

**Spots are identified by a slug**, a readable ID made from the title plus six random characters, like `riverfront-park-k3x9qa`. Routes call this `slug`, `id` or `spotId`, but it's always the same value.

## Route groups

| Group | Base path | Covers |
|---|---|---|
| [Ping](ping.md) | `/api/v1/ping` | Health check |
| [Users](users.md) | `/api/v1/users` | Accounts, login and logout |
| [Spots](spots.md) | `/api/v1/spots` | Cities, spots, reviews and seeding |
| [Filter](filter.md) | `/api/v1/filter` | Category and tag filters |
| [Bookmark](bookmark.md) | `/api/v1/bookmark` | Saving spots |
| [Report](report.md) | `/api/v1/report` | Flagging spots and moderation |
| [Rank](rank.md) | `/api/v1/rank` | AI search |
| [AI](ai.md) | `/api/v1/ai` | Tag suggestions and themes |
| [Itinerary](itinerary.md) | `/api/v1/itinerary` | One-day route planner |
| [Recommend](recommend.md) | `/api/v1/recommend` | Similar spots and recommendations |

The AI-backed groups all rely on a separate Python service. See [How the AI features work](how-ai-works.md).
