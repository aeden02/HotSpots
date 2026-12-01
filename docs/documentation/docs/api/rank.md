# Rank (AI search) — `/api/v1/rank`

| Method & path | Access | What it does |
|---|---|---|
| `POST /rank/rank` | Anyone | Finds the spots in a city that best match a search. Send `{ query, city }`. |

**Under the hood:** the backend sends the search and each spot's title and description to the AI server. The AI server scores every spot against the search using [word meanings](how-ai-works.md#kind-1-word-meanings-word2vec), keeps spots scoring **0.45 or higher**, and returns the **top 5**, best first. Each spot comes back with its `score`. The AI server has 10 seconds to answer.

!!! note
    `GET /spots/searchSpots` does the same thing. It has no time limit, returns `500` instead of `503` when the AI fails, and doesn't drop unknown IDs. Prefer `/rank/rank`.
