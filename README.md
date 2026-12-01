# HotSpots
 
HotSpots helps visitors to Fort Smith find locally recommended places that paid listings miss, and gives locals an easy way to add them. 

- **Explore** a city's spots on a map and in a list, filter by AI-generated tags, and browse AI-made themes like "Date night".
- **Search** by describing what you want ("quiet place to study") and get AI-ranked results, with keyword search as a fallback. 
- **Plan a day:** pick your hours and interests and get a schedule of stops with drive times. 
- **Contribute** (members): submit spots (Tagged automatically, with a duplicate check), bookmark spots, and edit or delete your own posts. 

**Team 4, CS 40003 Software Engineering, University of Arkansas – Fort Smith, Fall 2026**
 
| Member | Responsibilities |
|---|---|
| Christian Rawley | Tech Lead, Backend, Database |
| Allison Eden | Product Owner, Frontend, Quality/DevOps |
| Thien Le | Scrum Master, AI/ML |
 
## Tech stack
 
| Part | Tool |
|---|---|
| Frontend | React (Vite) |
| Backend | Express (Node.js) |
| Database | MongoDB |
| AI | Ollama (local models) |
| Containers | Docker Compose |
 
Full versions and licenses are in [DEPENDENCIES.md](DEPENDENCIES.md).
 
---
 
## Prerequisites
 
You need **Git** and a **container engine** that supports `docker compose`. The team uses **Rancher Desktop** (open source) instead of Docker Desktop.
 
### Windows
 
Run these in **PowerShell as Administrator** (right-click Start → Terminal (Admin)).
 
1. **Turn on WSL2**, then restart your computer:
```powershell
   wsl --install
```
2. **Install Git**:
```powershell
   winget install --id Git.Git -e
   git config --global core.autocrlf input
```
3. **Install Rancher Desktop**:
```powershell
   winget install --id SUSE.RancherDesktop -e
```
   On first launch, set **Container engine** to **dockerd (moby)** and **uncheck Kubernetes**. Wait until it finishes starting.
4. **Check it works** (in a new, normal terminal):
```powershell
   docker run hello-world
```
   You should see "Hello from Docker!"
 
### macOS / Linux
 
- **macOS:** install Git and [Rancher Desktop](https://rancherdesktop.io/) (choose **dockerd (moby)**, uncheck Kubernetes).
- **Linux:** install Git, [Docker Engine](https://docs.docker.com/engine/install/), and the Docker Compose plugin.
Check with `docker run hello-world`.
 
### Only for local development (optional)
 
To run the frontend outside Docker, install **Node.js 22** (the version in `.nvmrc`). On Windows, [nvm-windows](https://github.com/coreybutler/nvm-windows) makes this easy:
```powershell
nvm install 22
nvm use 22
```
 
---
 
## Setup and run
 
1. **Clone the repo** and go into it:
```bash
   git clone https://github.com/aeden02/HotSpots.git
   cd HotSpots
```
2. **Create your settings file** from the example:
```bash
   cp .env.example .env
```
   (In Windows PowerShell, `cp` works too.) Never commit `.env`. The default settings use the local database started by Docker. Team members who use the shared MongoDB Atlas database put its address in `MONGODB_URI` in their own `.env`
3. **Start everything** (make sure Rancher Desktop is running first):
```bash
   docker compose up --build
```
   The first run downloads several GB of images and can take a few minutes.
4. **Download the AI model** (first time only; it's saved between restarts). In a second terminal:
```bash
   docker compose exec ollama ollama pull qwen2.5:3b
```
   The AI service also downloads a word model (about 1.7 GB) the first time it starts. Until that finishes, AI search and tagging aren't available; the rest of the app works. Watch its progress with `docker compose logs -f ai`.

5. **Load the Fort Smith data** (first time only):
```bash
   docker compose exec backend node tools/seed.js
```
   This creates the city, two demo accounts, and about 20 spots imported from OpenStreetMap. It's safe to run again; it skips anything that already exists. If it ends with `Request to … failed: 504`, the free OpenStreetMap servers are busy: run the same command again in a few minutes.

   Other cities are imported automatically: when someone signs up with a city that isn't in the database yet, the backend fetches its spots from OpenStreetMap in the background. To preview a city's spots without saving anything:
   ```bash
      docker compose exec backend node tools/osmSpots.js "Van Buren, AR" 5
   ```
   
6. **Open the app:** http://localhost:5173 and sign in with a [demo account](#demo-accounts).

### Demo accounts

| Role | Email | Password | 
|---|---|---|
| Member | `demo@hotspots.test` | `HotSpots2026!` | 
| Admin | `admin@hotspots.test` | `HotSpots2026!` | 

These are local test accounts created by the seed script. To use a different password, set `DEMO_PASSWORD` in `.env` before running it.

### Services
 
| Service | URL | Purpose |
|---|---|---|
| Frontend | http://localhost:5173 | React app |
| Backend | http://localhost:4000 | Express API |
| MongoDB | localhost:27017 | Database |
| Ollama | http://localhost:11434 | Local AI models |
| AI service | http://localhost:8000 | Search rankings, tags, themes, and itineraries | 
 
### Stop
 
Press `Ctrl+C` in the terminal running Compose, or run:
```bash
docker compose down
```
Your data is kept in Docker volumes, so it's still there next time you start.
 
To **wipe all data** and start fresh (this deletes the database and downloaded models):
```bash
docker compose down -v
```
 
---
 
## Development
 
Work on a branch, never directly on `main`:
```bash
git checkout -b feature/<what-you-are-doing>
```
Push it, open a pull request, and get one teammate's review. CI must pass before merging.
 
### Frontend without Docker
 
Faster for day-to-day work because the page updates as you save:
```bash
cd frontend
npm install
npm run dev
```
API calls to `/api/...` are forwarded to the backend at `http://localhost:4000` (set in `frontend/vite.config.js`). If the Docker frontend is also running, it's using port 5173, so Vite picks the next free port (like 5174). Open the address `npm run dev` prints.
 
### Tests and checks
 
From `frontend/`:
```bash
npm run lint    # check code style and common mistakes
npm run build   # make sure the app builds
npm test        # run tests
```
From `backend/`:
```bash
npm install
npm test
npm run test:integration 
``` 
CI runs these automatically on every push and pull request (see `.github/workflows/ci.yml`), and also checks that the Docker images build.
 
### AI evaluation

The AI feature is evaluated against a keyword (TF-IDF) baseline. [ai/README.md](ai/README.md) explains how to reproduce it (`python experiment.py run`), and [ai/RESULTS.md](ai/RESULTS.md) has the current results.


---
 
## Project structure
 
```
.
├── frontend/            React app (Vite)
├── backend/             Express API
│   └── tools/           Seed script, OpenStreetMap import, address lookup
├── ai/                  AI service (Python): search, tags, themes, itineraries, evaluation
├── docs/                Documentation site  
├── .github/workflows/   CI configuration
├── docker-compose.yml   Starts all services
├── .env.example         Settings template (copy to .env)
├── .nvmrc               Node.js version
├── DEPENDENCIES.md      Dependency inventory
└── README.md
```
 
---
 
## Troubleshooting
 
**`failed to connect to the docker API ... dockerDesktopLinuxEngine`**
Docker is pointed at Docker Desktop instead of Rancher Desktop. Make sure Rancher Desktop is running, then:
```bash
docker context use default
```
 
**`no configuration file provided: not found`**
You're not in the repo root. `cd` to the folder that contains `docker-compose.yml`.
 
**`port is already allocated`**
Something else is using that port (often a second copy of the app). Run `docker compose down`, or stop the other program.
 
**Line-ending warnings (`LF will be replaced by CRLF`)**
Harmless. Run `git config --global core.autocrlf input`. The repo's `.gitattributes` keeps files in Linux format.
 
**Ollama is slow or crashes (Windows)**
WSL2 may need more memory. Create `C:\Users\<you>\.wslconfig` with:
```
[wsl2]
memory=8GB
```
Use about half your computer's RAM, then run `wsl --shutdown` and restart Rancher Desktop.
 

**The City dropdown on sign up is empty, or there are no spots** 
The database hasn't been set up yet. Run step 5 (`docker compose exec backend node tools/seed.js`).

**AI search says it's unavailable right after starting** 
The AI service is still downloading its word model (about 1.7 GB) on first start. Check with `docker compose logs -f ai`; it's ready when the download finishes. Keyword search works in the meantime.

**The planner says "Stops picked by matching your interests to spot tags"**
The AI model didn't answer within its time limit, which is common on a laptop without a graphics card, so a tag-based plan was used instead. The first request after starting can take about 30 seconds while the model loads; try again once it's warm.

**The `ai` container stops by itself**
It probably ran out of memory. Give the virtual machine more (Rancher Desktop: **Preferences → Virtual Machine**, 8 GB if you can), then run `docker compose up -d ai`.

**The app shows old or different data than expected**
Check `MONGODB_URI` in your `.env`. `mongodb://mongo:27017` is the local database. Anything else (like a `mongodb+srv://` address) is a different, possibly shared, database. `docker compose down -v` only resets the local one.

---
 
## Data attribution
 
Spot data includes information from OpenStreetMap. © OpenStreetMap contributors, available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
 