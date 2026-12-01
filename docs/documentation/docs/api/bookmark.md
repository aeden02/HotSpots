# Bookmark — `/api/v1/bookmark`

| Method & path | Access | What it does |
|---|---|---|
| `POST /bookmark/:slug` | Logged in | Saves a spot to your bookmarks. |
| `DELETE /bookmark/:slug` | Logged in | Removes a spot from your bookmarks. |

Bookmarking the same spot twice does nothing extra. The reply tells you whether anything actually changed.
