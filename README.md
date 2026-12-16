# Insurance Agent Copilot

I built this CRM demo around a question an insurance agent might ask after a busy day: who did I promise to call back, and what did we talk about last time?

Open the dashboard and pick **Konfirmasi agenda percakapan**. It takes you to Nadia Aruna's lead page, where you can read the note from her last call. You can also search for her by name under **Prospek**. The interface is in Indonesian, and all the people and conversations in the demo are made up.

## Run the demo

From the repo root, use Node.js 22 or newer and run these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000). The Next.js app reads local sample data, so you can explore it without an account or API keys.

## What I've built so far

The dashboard, lead search, and interaction history work on desktop and mobile. The other navigation items open preview pages. My next step is to let an agent sign in, save a lead, and mark a follow-up complete. AI drafts and scheduled reminders come later. Agents will review drafts and send WhatsApp messages themselves.

I wrote the database schema separately so I could test what happens when two agents have leads in the same database. Each interaction references both the lead and its owner. That way, a note belonging to one agent can't be attached to another agent's lead. The [architecture diagrams](docs/architecture.md) show those relationships, and the [PRD](docs/PRD.md) covers the planned workflow.

## Run the API

Open a second PowerShell terminal at the repo root with Python 3.12 installed.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/api --reload --port 8000
```

The API currently exposes a health check. Open [the health endpoint](http://localhost:8000/health) and look for `{"status":"ok"}`, or open [the API docs](http://localhost:8000/docs).

## Try the database locally

Start Docker before running the commands below. The reset replaces the local database with the schema and sample records, including two test identities used to check row-level security.

```powershell
npm.cmd exec --yes --package=supabase -- supabase start
npm.cmd exec --yes --package=supabase -- supabase db reset --local
npm.cmd exec --yes --package=supabase -- supabase test db
```

The web, API, and automation directories each include an optional `.env.example`. Keep the LLM key and reminder secret on the server when configuring those integrations.

## Run the checks

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run typecheck
npm.cmd exec -w @copilot/web -- playwright install chromium --only-shell
npm.cmd run test:e2e

Push-Location apps/api
..\..\.venv\Scripts\python.exe -m pytest
..\..\.venv\Scripts\python.exe -m ruff check .
Pop-Location
```

Playwright starts the production build on port 3100. Set `PLAYWRIGHT_PORT` to use a different port, or set `PLAYWRIGHT_CHANNEL` to `chrome` to use an installed copy of Chrome.

For the first release, the build, lint, type check, eight HTTP route checks, and API health test passed on Windows. All three Playwright tests passed twice, including keyboard navigation at a 375 px viewport width. Ruff and the six Mermaid diagrams also passed their checks.

I tested the migration, ran the seed twice, and checked 13 database assertions on embedded PostgreSQL 19 with simulated Supabase Auth. Running the pgTAP suite on the full Supabase PostgreSQL 17 stack is still pending.
