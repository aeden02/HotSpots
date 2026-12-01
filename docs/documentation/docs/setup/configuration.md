# Configuration

With `docker compose up --build`, no configuration is needed. Every setting has a working default.

To change a setting, copy the example file and edit it:

```bash
cp .env.example .env
```

## Backend

| Variable | Default (Docker) | Description |
|---|---|---|
| `SESSION_SECRET` | `dev-only-session-secret` | Signs the login cookie. Set a real value outside local development. |
| `MONGODB_URI` | `mongodb://mongo:27017` | MongoDB connection string. |
| `AI_URL` | `http://ai:8000` | Where the backend finds the AI server. |
| `PORT` | `4000` | Port the backend listens on. |

## AI server

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_URL` | `http://ollama:11434` | Where the AI server finds Ollama. |
| `OLLAMA_MODEL` | `qwen2.5:3b` | Language model used for themes and itineraries. |
