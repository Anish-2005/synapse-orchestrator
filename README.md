# Synapse Orchestrator

[Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)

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
- `web/` — Next.js (App Router) dashboard: live agent graph, run history,
  usage, org admin, email/password sign-in, and Google sign-in through Firebase.
- `tests/` — full offline test suite (mock LLM, SQLite, inline dispatch).

## Run locally on Windows

Install Python 3.12, Node.js 24, and PowerShell 7.

```powershell
python -m pip install -r requirements.txt pytest
npm.cmd --prefix web ci
```

From the repository root, run each service in its own PowerShell 7 terminal.

```powershell
pwsh -File scripts/dev.ps1 api
pwsh -File scripts/dev.ps1 web
```

Open the [dashboard](http://localhost:3000/signup) and continue with Google or create a workspace using a test email and a password of at least eight characters. Firebase authorizes the `localhost` hostname for Google sign-in. Submit a task from **Runs** to see the run trace. The launcher uses a separate SQLite database in `.local/` and a deterministic mock model. Built-in email/password sign-in and mock runs work offline. The backend exposes [API docs](http://127.0.0.1:8000/docs) and a [readiness check](http://127.0.0.1:8000/ready).

Run `python -m pytest tests -q` and `npm.cmd --prefix web run build` to check the backend and frontend.

## Authentication

The web UI supports built-in email/password sign-in, Google sign-in, and invite
flows. To configure Google sign-in for a deployed environment, enable the Google
provider in Firebase and authorize the frontend hostname. Then set `FIREBASE_PROJECT_ID` on the
API and the four `NEXT_PUBLIC_FIREBASE_*` variables in `web/.env.local.example`
on the web build. The frontend exchanges the Firebase ID token for a Synapse JWT via
`POST /api/v1/auth/firebase`, which verifies the token server-side (RS256
against Google's public-key metadata, no service account needed) and
auto-provisions an organization + admin on first sign-in. Invite codes let a
new sign-up join an existing team. Set `NEXT_PUBLIC_FIREBASE_PASSWORD_ENABLED=false`
to keep Synapse password sign-in alongside Google.

- REST calls: browser → Next.js proxy (httpOnly cookie → `Authorization`
  header) → API.
- WebSocket: the browser uses the same HTTP-only session cookie. The API checks
  the browser's origin against `FRONTEND_URL`. Non-browser clients can send a
  bearer token using the `token` query parameter.
- The API's own password login/signup endpoints remain available for CLI / CI
  usage.

## Run lifecycle & streaming

Every event is persisted to the `events` table (authoritative for replay) and
published to Redis (`synapse:run:{run_id}`) as a fast path. A late-joining
WebSocket client is backfilled from the DB with exponential-backoff auto-reconnect,
recovering missed messages by polling — two delivery channels, one source of truth.

## Features & Capabilities

- **Self-Architecting Agent Swarm**: Meta-planner dynamically designs a bespoke LangGraph DAG per task.
- **Critic Feedback Loop**: Validates outputs and triggers intelligent team re-architecting on failure.
- **Production Database Architecture**: Fully backed by SQLAlchemy models (`Organization`, `User`, `ApiKey`, `Run`, `Iteration`, `AgentExecution`, `Event`, `Invite`) supporting PostgreSQL in production and WAL-mode SQLite in development/tests.
- **Trace Export**: Download complete orchestration run histories and decision traces as structured JSON (`GET /api/v1/runs/{id}/export`).
- **Live Real-Time Streaming**: Resilient WebSocket stream with automatic exponential-backoff reconnect and historical event backfilling.
- **Enterprise Multi-Tenancy**: Org isolation, rate limiting (Redis/in-process fallback), API keys, and invite codes.
- **WCAG 2.2 AA Accessibility**: Full keyboard navigation, screen-reader labels, compliant color contrast, and instant feedback states.

## Docker verification

`docker compose --env-file .env.example up --build -d --wait` runs Next.js,
FastAPI, Celery, PostgreSQL, and Redis. Open [the dashboard](http://localhost:3000/signup)
and submit a run. Check [API readiness](http://localhost:8000/ready) and use
`docker compose logs -f api worker web` to follow execution. Stop the stack
with `docker compose down`.

## Deploy on Vercel

Use the repository root as the Vercel project root and select the **Services**
framework preset. The checked-in `vercel.toml` serves Next.js and binds the
FastAPI service through an internal URL. The dashboard polls for persisted run
events on Vercel. The Python worker runs through Vercel Queues.

- Set `DATABASE_URL` to a PostgreSQL connection string from your chosen provider.
  A Vercel integration can supply it as `POSTGRES_URL` instead.
- Add a unique, sensitive `JWT_SECRET` with at least 32 characters and keep
  Vercel OIDC enabled for the queue publisher.
- Add `GROQ_API_KEY` if you want live model output. A deployment without a model
  key uses the deterministic mock.

Add the variables to the Production environment before deploying with
`vercel deploy --prod`. Check `/ready`, then create a workspace and submit a run
from the dashboard. Configure a separate database and signing secret for
preview deployments if you want previews to run end to end.

## Public Docker deployment

Deploy to a Docker host with ports 80 and 443 open. Point the intended hostname
at that host. Caddy serves HTTPS and forwards WebSockets on the same hostname.
The application, database, and queue have no public service ports of their own.

1. Copy `.env.production.example` to `.env.production`.
2. Set `SYNAPSE_DOMAIN` to the hostname. Generate a separate random value for
   each of `JWT_SECRET` and `POSTGRES_PASSWORD` using `openssl rand -hex 32`.
3. Set `GROQ_API_KEY` if the workspace should use the live model. An empty key
   selects the mock model. Configure Firebase only if the workspace needs it.
4. Start the services and check their status.

   ```bash
   docker compose --env-file .env.production -f docker-compose.yml -f compose.production.yml up --build -d --wait
   docker compose --env-file .env.production -f docker-compose.yml -f compose.production.yml ps
   ```

5. Open `https://<hostname>/ready`, then create a test workspace at
   `https://<hostname>/signup`. Submit a run and verify its trace, usage, and
   JSON export. Back up PostgreSQL and load-test before onboarding users.
