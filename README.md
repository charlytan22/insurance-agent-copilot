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

Choose **Workspace agen** to sign in to the connected CRM. Create a lead, record a call, schedule a follow-up, then mark it complete and refresh. You can edit, search and archive leads, read archived histories, and reschedule or cancel open tasks. Pipeline lets you move a prospect between stages. Analytics counts unarchived leads and their follow-ups, excluding cancellations from the completion rate. Under Pengaturan you can turn reminders on or off and choose a time zone for viewing and scheduling calls. The default follows the browser at sign-in. Prospects appear in a scrollable table, and one agent cannot keep two active leads with the same contact. Overview and Prospek use the signed-in account. Sign out to explore the synthetic demo. AI drafts are still planned. Agents will review drafts and send WhatsApp messages themselves.

I wrote the database schema separately so I could test what happens when two agents have leads in the same database. Each interaction references both the lead and its owner. That way, a note belonging to one agent can't be attached to another agent's lead. The [architecture diagrams](docs/architecture.md) show those relationships, and the [PRD](docs/PRD.md) covers the planned workflow.

## Run the API

Open a second PowerShell terminal at the repo root with Python 3.12 installed.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/api --reload --port 8012
```

FastAPI checks the session with Supabase Auth and forwards the same user token to PostgREST for CRM reads and writes. Open [the health endpoint](http://localhost:8012/health) and look for `{"status":"ok"}`, or open [the API docs](http://localhost:8012/docs).

## Try the database locally

Start Docker before running the commands below. The reset replaces the local database with the schema and sample records, including two test identities used to check row-level security.

```powershell
npm.cmd exec --yes --package=supabase -- supabase start
npm.cmd exec --yes --package=supabase -- supabase db reset --local
npm.cmd exec --yes --package=supabase -- supabase test db
```

To connect the workspace, apply all migrations in filename order. In local Supabase Studio, create a confirmed email/password user under Authentication. Create a second test account to check that each agent sees only their own records. The database provisions each agent profile automatically.

Copy `apps/web/.env.example` to `apps/web/.env.local`. Fill in the Supabase URL and publishable key. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the FastAPI terminal for the same project. Restart both processes, open `/workspace` and sign in. Next.js stores the access token in an HTTP-only cookie and asks for sign-in again when it expires. Use HTTPS for a production deployment.

The web, API, and automation directories each include an optional `.env.example`. Keep the LLM key and reminder secret on the server when configuring those integrations.

The hosted demo uses Supabase Cron to check for due follow-ups every five minutes. Refresh the workspace to see **Pengingat aktif** next to a task. The [automation guide](automation/README.md) also covers running the same check through n8n and FastAPI. Neither scheduler sends customer messages.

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

For the connected CRM browser test, start FastAPI and supply two dedicated accounts in a disposable Supabase test project. Set `CRM_TEST_EMAIL`, `CRM_TEST_PASSWORD`, `CRM_SECOND_EMAIL`, and `CRM_SECOND_PASSWORD` in the Playwright terminal. The test creates a synthetic lead, records a note, completes a follow-up, reloads the page and checks visibility from the second account. It skips when those credentials are absent.
