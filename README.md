# Synapse Orchestrator

Self-architecting multi-agent orchestration as a service. The **Meta-Planner**
designs a bespoke agent team (roles + dependency graph) per task; the **Agent
Factory** compiles it into a LangGraph graph and runs it; the **Critic** scores
the result and, on failure, feeds its feedback back to the Meta-Planner, which
redesigns the team — not a retry with the same graph. Works fully offline in
mock LLM mode (zero cost, deterministic).

## Stack

- `core/` — the sink-agnostic orchestration loop. Emits structured events
  (`run.started`, `plan.generated`, `agent.started`, `critic.verdict`,
  `run.rearchitecting`, …) through a single callback; the CLI and the web
  service are interchangeable sinks.
- `cli/` — event-driven terminal client (`python -m cli.main`).
- `api/` — FastAPI service: org multi-tenancy, JWT + API keys, run lifecycle,
  event persistence (source of truth) + Redis pub/sub fast path, WebSocket
  streaming, Celery/inline workers, usage & cost aggregation.
- `web/` — Next.js (App Router) dashboard: live agent-graph streaming over
  WebSocket, run history, usage, org admin. Firebase Auth (email/password +
  Google).
- `tests/` — full offline test suite (mock LLM, SQLite, inline dispatch).

## Quick start

```powershell
# backend
pip install -r requirements.txt
Copy-Item .env.example .env          # edit keys; empty GROQ_API_KEY => mock mode
uvicorn api.main:app --reload --port 8000

# frontend
cd web
npm install
Copy-Item .env.local.example .env.local
npm run dev                          # http://localhost:5173

# tests
python -m pytest tests -q
```

## Authentication

The web UI signs in through **Firebase Auth** (email/password and Google). The
frontend exchanges the Firebase ID token for a Synapse JWT via
`POST /api/v1/auth/firebase`, which verifies the token server-side (RS256
against Google's public-key metadata, no service account needed) and
auto-provisions an organization + admin on first sign-in. Invite codes let a
new sign-up join an existing team.

- Set `FIREBASE_PROJECT_ID` in `.env` (empty disables Firebase auth).
- REST calls: browser → Next.js middleware (httpOnly cookie → `Authorization`
  header) → rewrite → API.
- WebSocket: browser → API directly, authenticated with the JWT query param.
- The API's own password login/signup endpoints remain available for CLI / CI
  usage.

## Run lifecycle & streaming

Every event is persisted to the `events` table (authoritative for replay) and
published to Redis (`synapse:run:{run_id}`) as a fast path. A late-joining
WebSocket client is backfilled from the DB and recovers missed messages by
polling — two delivery channels, one source of truth.

## Deployment

`docker-compose.yml` runs the API, Celery worker, Postgres, Redis, and the
built Next.js frontend (see the compose file for environment wiring).
