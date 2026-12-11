<div align="center">
  <img src="app/icon.svg" width="76" height="76" alt="Synapse mark" />
  <h1>Synapse Orchestrator</h1>
  <p><strong>Agent teams that adapt to the task.</strong></p>
  <p>Describe an objective. Synapse assembles a purpose-built team of AI agents, runs their workflow, reviews the result, and redesigns the team when it needs another pass.</p>
  <p>
    <a href="https://github.com/Anish-2005/synapse-orchestrator/actions/workflows/ci.yml"><img src="https://github.com/Anish-2005/synapse-orchestrator/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-284f7a.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Python-3.12%2B-284f7a.svg?logo=python&logoColor=white" alt="Python 3.12 or newer" />
    <img src="https://img.shields.io/badge/Next.js-16-284f7a.svg?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  </p>
  <p><a href="#get-started">Get started</a> · <a href="#how-it-works">How it works</a> · <a href="#architecture">Architecture</a> · <a href="CONTRIBUTING.md">Contributing</a></p>
</div>

---

## What Synapse does

Most agent runners execute a fixed workflow. Synapse builds a workflow for each
task. A **Meta-Planner** selects agent roles and dependencies, the **Agent
Factory** turns that plan into a runnable LangGraph workflow, and a **Critic**
reviews the result. When important coverage is missing, its feedback goes back
to the planner to redesign the team for another iteration.

Runs stream live events to the dashboard and retain their plans, agent outputs,
reviews, token usage, and costs for inspection. A deterministic mock model lets
you explore the full run lifecycle locally without a model API key.

## How it works

```mermaid
flowchart LR
    U[Task] --> P[Meta-Planner]
    P -->|Roles and dependencies| F[Agent Factory]
    F --> G[LangGraph team]
    G --> A[Agents execute]
    A --> C[Critic review]
    C -->|Accepted| R[Run result and trace]
    C -->|Needs work: feedback| P
```

Each run produces an inspectable event trace. If review calls for another pass,
Synapse creates a revised team using the critic's feedback instead of simply
repeating the same graph.

## Capabilities

| Plan | Execute | Inspect |
| --- | --- | --- |
| Task-specific agent roles | Dependency-aware LangGraph runs | Live run events and agent graph |
| Critic-driven team redesign | Inline or queued workers | Run history and JSON trace export |
| Mock mode for local workflows | Org-scoped users and API keys | Token, cost, and outcome summaries |

### Built for an end-to-end workflow

- **Web app** — Next.js dashboard for runs, usage, organization settings, and
  email/password or Google sign-in.
- **API** — FastAPI service for authentication, organizations, run lifecycle,
  event history, exports, and usage reporting.
- **CLI and core** — event-driven Python client and sink-agnostic orchestration
  engine.
- **Streaming and recovery** — persisted events support replay; Redis provides
  a fast pub/sub path, with reconnect and backfill for late clients.

## Architecture

| Area | Responsibility | Main technologies |
| --- | --- | --- |
| `core/` | Planning, agent graph construction, critic loop, and run events | Python, LangGraph |
| `app/` | Run console, usage, admin settings, session routes, and the queue consumer | Next.js, React, TypeScript |
| `synapse_api/` | Authentication, persistence, streaming, and orchestration jobs | FastAPI, SQLAlchemy, Redis, Celery |
| `api/backend.py` | Vercel Python function that serves signed requests from Next.js | Python, FastAPI |
| `cli/` | Terminal entry point for orchestration runs | Python |
| `tests/` | Offline backend tests with SQLite and mock model | pytest |

## Get started

### Requirements

- Python 3.12+
- Node.js 24+
- PowerShell 7 for the local development launcher

Install the dependencies from the repository root:

```powershell
python -m pip install -r requirements.txt pytest
npm.cmd ci
```

Open two PowerShell terminals and start the API and web app:

```powershell
pwsh -File scripts/dev.ps1 api
```

```powershell
pwsh -File scripts/dev.ps1 web
```

Open [Synapse](http://localhost:3000/signup), create a workspace, then submit a
task from **Runs**. The local launcher uses SQLite and a deterministic mock
model. Email/password login and mock runs work without external credentials.
Google sign-in requires Firebase configuration for the local hostname.

Useful local endpoints:

| Service | URL |
| --- | --- |
| Dashboard | <http://localhost:3000> |
| API documentation | <http://127.0.0.1:8000/docs> |
| API readiness | <http://127.0.0.1:8000/ready> |

### Run checks

```powershell
python -m pytest tests -v
npm.cmd run typecheck
npm.cmd run build
```

These checks also run in GitHub Actions for pushes to `main` and pull requests.

## Configuration

The local launcher defaults to mock model responses. To use live model output,
configure `GROQ_API_KEY`. To enable Google sign-in, enable the Google provider
in Firebase, authorize the frontend hostname, and configure `FIREBASE_PROJECT_ID`
for the API plus the `NEXT_PUBLIC_FIREBASE_*` values for the web build.

The frontend exchanges a Firebase ID token for a Synapse session through
`POST /api/v1/auth/firebase`; the API verifies the token and provisions an
organization and admin for a first-time user. Email/password endpoints remain
available for the web app and CLI/CI clients.

## Deployment

### Vercel

One Vercel project deploys the Next.js dashboard, FastAPI function, and managed
queue consumer together. The dashboard uses the same domain for sign-in, run
submission, and run updates. Vercel deployments poll for updates and use the
`synapse-runs` queue to execute runs in the background.

1. Select **Next.js** as the Framework Preset and use the **repository root**.
   If upgrading an existing project, change the preset from Services and
   clear any old build, install, or output directory overrides. Keep Fluid
   Compute and Vercel OIDC enabled and expose the system environment variables.
2. Set `DATABASE_URL` to your PostgreSQL provider's `postgresql://` connection
   string, or supply it as `POSTGRES_URL`. Set a unique `JWT_SECRET` of at
   least 32 characters. Both runtimes use the same project variables.
3. Add `GROQ_API_KEY` for live model responses. An empty key uses the
   deterministic mock. For Google sign-in, set `FIREBASE_PROJECT_ID` and the
   four `NEXT_PUBLIC_FIREBASE_*` values in [`.env.local.example`](.env.local.example),
   enable the Google provider, and authorize the deployed hostname in Firebase.
4. For protected previews, enable **Protection Bypass for Automation** in the
   project settings so Next.js can call the Python function on the preview
   URL. Using a separate preview database and signing secret keeps preview
   runs isolated from production.

Deploy the latest commit from the Vercel dashboard or run this command from
the repository root:

```bash
vercel deploy --prod
```

After deployment, open `/ready` and confirm it returns `"status":"ready"`.
Open `/login` to check the artwork and sign-in controls. Create a test
workspace, submit a run, and wait for it to reach **Completed** in the
dashboard. This exercises the backend, database, queue, and update polling.

### Docker

For a public Docker deployment, start with `.env.production.example`, set a
domain and unique secrets, then run:

```bash
docker compose --env-file .env.production \
  -f docker-compose.yml -f compose.production.yml up --build -d --wait
```

Caddy provides HTTPS and WebSocket routing. Check the deployed `/ready` route
and submit a test run from `/signup`.

## Contributing and license

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the local
setup, checks, and pull request guidelines. Synapse is released under the
[MIT License](LICENSE).
