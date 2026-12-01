# Ping — `/api/v1/ping`

Used to check that the server is running.

| Method & path | Access | What it does |
|---|---|---|
| `GET /ping` | Anyone | Replies `{ "message": "pong" }`. |
| `GET /ping/give-me-an-error` | Anyone | Always replies with a `400` error. Used to test error handling. |
