# Report — `/api/v1/report`

Lets users flag bad spots and lets admins deal with them.

| Method & path | Access | What it does |
|---|---|---|
| `POST /report` | Logged in | Reports a spot. Send `{ spotId, reason }`. |
| `GET /report` | Admin | Lists every report. |
| `DELETE /report/:id` | Admin | Ignores a report by deleting the report and keeping the spot. |
| `DELETE /report/:id/spot` | Admin | Agrees with a report. Deletes the spot, removes it from everyone's bookmarks and recently viewed lists, and clears **every** report about that spot. |
