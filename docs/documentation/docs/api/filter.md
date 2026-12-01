# Filter — `/api/v1/filter`

Simple filters. No AI involved.

| Method & path | Access | What it does |
|---|---|---|
| `POST /filter/category` | Anyone | Spots in a city with a given category. Send `{ city, category }`. |
| `POST /filter/tags` | Anyone | Spots in a city that have **at least one** of the given tags. Send `{ city, tags: [...] }`. |
