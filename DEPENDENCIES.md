# Dependency inventory

Major dependencies of HotSpots, with the versions the project runs, their licenses, and what they're used for. JavaScript versions are from `frontend/package-lock.json` and `backend/package-lock.json`; Python versions are from `ai/requirements.txt`. Items marked ⚠ have a license note below.

## Runtimes and infrastructure

| Name | Version | License | Purpose | Source |
|---|---|---|---|---|
| Node.js | 22 (`.nvmrc`, `node:22-alpine` image) | MIT | Runs the frontend tooling and the backend | https://nodejs.org |
| Python | 3.12 (`python:3.12-slim` image) | PSF-2.0 | Runs the AI service | https://www.python.org |
| Docker Engine and Docker Compose | current | Apache-2.0 | Builds and runs all services | https://github.com/moby/moby, https://github.com/docker/compose |
| Rancher Desktop | current | Apache-2.0 | Container engine on Windows and macOS | https://rancherdesktop.io |
| MongoDB | 7.0 (`mongo:7` image) | SSPL-1.0 (approved by professor) | Database | https://www.mongodb.com |
| Ollama | `ollama/ollama` image (0.40.x) | MIT | Runs the local language model | https://github.com/ollama/ollama |
| Git | current | GPL-2.0 | Version control | https://git-scm.com |

## Frontend (`frontend/`)

| Name | Version | License | Purpose | Source |
|---|---|---|---|---|
| react, react-dom | 19.3.1 | MIT | User interface | https://react.dev |
| react-router | 8.5.1 | MIT | Pages and navigation | https://reactrouter.com |
| axios | 1.21.1 | MIT | Calls to the backend API | https://axios-http.com |
| leaflet | 1.9.4 | BSD-2-Clause | Maps (spots map, address picker) | https://leafletjs.com |
| lucide-react | 1.81.0 | ISC | Tag icons | https://lucide.dev |
| tailwindcss, @tailwindcss/vite | 4.3.5 | MIT | Styling | https://tailwindcss.com |
| vite | 8.3.7 | MIT | Dev server and build (dev) | https://vite.dev |
| @vitejs/plugin-react | 6.3.0 | MIT | React support for Vite (dev) | https://github.com/vitejs/vite-plugin-react |
| vitest | 5.1.0 | MIT | Test runner (dev) | https://vitest.dev |
| @testing-library/react | 16.3.3 | MIT | Component tests (dev) | https://testing-library.com |
| @testing-library/jest-dom | 7.0.1 | MIT | Test assertions (dev) | https://github.com/testing-library/jest-dom |
| jsdom | 31.0.0 | MIT | Browser environment for tests (dev) | https://github.com/jsdom/jsdom |
| eslint, @eslint/js | 9.39.5 | MIT | Linting (dev) | https://eslint.org |
| eslint-plugin-react-hooks | 7.1.1 | MIT | React linting rules (dev) | https://react.dev |
| eslint-plugin-react-refresh | 0.5.7 | MIT | Linting for hot reload (dev) | https://github.com/ArnaudBarre/eslint-plugin-react-refresh |
| globals | 17.14.0 | MIT | Lint configuration (dev) | https://github.com/sindresorhus/globals |
| @types/react, @types/react-dom | 19.3.0 | MIT | Editor type hints (dev) | https://github.com/DefinitelyTyped/DefinitelyTyped |

## Backend (`backend/`)

| Name | Version | License | Purpose | Source |
|---|---|---|---|---|
| express | 5.3.0 | MIT | REST API server | https://expressjs.com |
| express-session | 1.19.0 | MIT | Sign-in sessions | https://github.com/expressjs/session |
| mongodb (Node driver) | 7.8.0 | Apache-2.0 | Database access | https://github.com/mongodb/node-mongodb-native |
| bcrypt | 6.0.0 | MIT | Password hashing | https://github.com/kelektiv/node.bcrypt.js |
| dotenv | 18.0.10 | BSD-2-Clause | Loads settings from `.env` | https://github.com/motdotla/dotenv |
| jest | 30.5.2 | MIT | Test runner (dev) | https://jestjs.io |
| supertest | 7.3.2 | MIT | API tests (dev) | https://github.com/forwardemail/supertest |
| mongodb-memory-server | 11.3.0 | MIT | In-memory database for tests (dev) | https://github.com/typegoose/mongodb-memory-server |

## AI service (`ai/`)

| Name | Version | License | Purpose | Source |
|---|---|---|---|---|
| gensim | 4.4.0 | LGPL-2.1 | Word vectors for search, tags and themes | https://radimrehurek.com/gensim |
| numpy | 2.3.5 | BSD-3-Clause | Vector math | https://numpy.org |
| scipy | 1.18.x (installed with gensim) | BSD-3-Clause | Required by gensim | https://scipy.org |
| smart_open | 10.x (installed with gensim) | MIT | Required by gensim | https://github.com/piskvorky/smart_open |

## AI models (downloaded at setup, not stored in the repo)

| Name | Version | License | Purpose | Source |
|---|---|---|---|---|
| qwen2.5:3b  | Ollama tag `qwen2.5:3b` | Qwen Research License (non-commericial) | Ranks spots for the day planner | https://ollama.com/library/qwen2.5 |
| word2vec-google-news-300 ⚠ | gensim-data release | No license stated | Word vectors for semantic search and tagging | https://github.com/piskvorky/gensim-data |

## Data and public services

| Name | License / terms | Purpose | Source |
|---|---|---|---|
| OpenStreetMap data | ODbL-1.0 | Spot names, addresses and coordinates | https://www.openstreetmap.org/copyright |
| OpenStreetMap tiles (`tile.openstreetmap.org`) | Free; OSMF Tile Usage Policy | Map images | https://operations.osmfoundation.org/policies/tiles |
| Nominatim | Free; Nominatim Usage Policy (max 1 request per second) | Address lookup | https://operations.osmfoundation.org/policies/nominatim |
| Overpass API (public servers) | Free public instances | Importing Fort Smith spots | https://wiki.openstreetmap.org/wiki/Overpass_API |

## License notes

- **MongoDB (SSPL-1.0):** MongoDB Community Server is free to use, but the SSPL is not approved by the Open Source Initiative. The team listed this as a risk in Sprint 1 and confirmed with the instructor that MongoDB is acceptable for this project. 
- **qwen2.5:3b (Qwen Research License):** the 3B size of Qwen2.5 is under Alibaba's non-commercial research license, not an open-source license. Hotspots is a non-commerical class project. 
- **word2vec-google-news-300:** the gensim-data catalog lists no license for these vectors. They are downloaded separately at runtime and not redistributed in this repository.