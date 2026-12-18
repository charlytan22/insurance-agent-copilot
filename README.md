# Insurance Agent Copilot

[![Insurance Agent Copilot dashboard with the follow-up queue and pipeline](docs/media/cover.png)](docs/media/overview.png)

An agent finishes a call and writes down “Telepon Nadia besok jam 3 sore WIB.” I built this project to see how much of the next step I could automate while keeping the agent in charge. The agent can check the date against the original note, edit the time and approve the callback. Sending a message stays manual.

[Watch the short walkthrough (WebM)](docs/media/walkthrough.webm) · [Architecture and database diagrams](docs/architecture.md) · [Product requirements](docs/PRD.md)

## Inside the workspace

These screenshots and the video show the running Next.js app with a simulated API, fictional prospects and a sample AI proposal. The video shows editing a proposed time. It doesn't save a record or run inference.

| [Overview](docs/media/overview.png) | [Prospect search](docs/media/prospects.png) |
| --- | --- |
| ![Open calls grouped by urgency](docs/media/overview.png) | ![Scrollable prospect table and archive filter](docs/media/prospects.png) |
| **Pipeline** | **Analytics** |
| ![Five stages with a stage selector on each prospect](docs/media/pipeline.png) | ![Stage counts and follow-up completion by period](docs/media/analytics.png) |

One tricky detail was the word “besok” (tomorrow). It means the day after the call, even if the agent opens the note a week later. The review screen keeps the source text visible above the suggested date and time.

![A call note and the editable callback proposal in Indonesian](docs/media/review.png)

## Run the demo

From the repo root, use Node.js 22 or newer and run these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000). The Next.js app reads local sample data, so you can explore it without an account or API keys.

Try **Konfirmasi agenda percakapan** to read Nadia Aruna’s last call note. The signed-out demo is read-only. To save changes, set up the API and Supabase below, then sign in under **Workspace agen**.

## How the connected app works

- Each note references both the prospect and the agent. A database constraint prevents a note from being attached to another agent’s prospect. Active contacts must be unique per agent.
- Moving a prospect updates the pipeline. Analytics counts unarchived prospects by creation date and follow-ups by due date. The 7, 30 and 90 day windows include today in the agent’s time zone. Cancelled tasks stay out of the completion rate.
- The local model proposes edits and drafts. The agent decides what to keep. No messages go out automatically and the app does not recommend insurance products.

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

The web, API, and automation directories each include an optional `.env.example`. Keep the reminder secret on the API server.

The hosted demo uses Supabase Cron to check for due follow-ups every five minutes. Refresh the workspace to see **Pengingat aktif** next to a task. The [automation guide](automation/README.md) also covers running the same check through n8n and FastAPI. Neither scheduler sends customer messages.

## Try the local AI assistant

Apply the AI review migration along with the earlier migrations. From the repository root, use the Python 3.12 environment above. I tested this CPU build on Windows x64.

```powershell
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements-ai.txt
curl.exe -fL https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf -o .venv/qwen.gguf
Get-FileHash .venv/qwen.gguf
```

The model I tested has SHA-256 `74A4DA8C9FDBCD15BD1F6D01D621410D31C6FC00986F5EB687824E7B93D7A9DB`. You can also set `LLM_MODEL` to the absolute path of the downloaded file in the API environment.

Open a prospect in the signed-in workspace and save a short synthetic note such as “Nama prospek: Rina Contoh. Email rina@example.com. Sedang diskusi, minta ditelepon kembali.” Choose **Ekstrak data** below that note. Check the suggested fields against the source and tick only the ones you want to save. **Buat draf pesan** opens an editable draft. Approve it to enable copying, or choose **Buang**.

Qwen runs on the FastAPI host. It reads one selected note of up to 1,500 characters. Extraction combines model output with source checks and rules for contacts and discussion status. For drafts, Qwen writes a short Indonesian follow-up question from the selected note. The API removes common contact patterns before drafting and rejects outputs with detected product claims, extra dates or unrelated content. These checks are heuristic. If a draft fails validation, no draft is saved. Try a clearer note with the agreed action and timing. A small model can miss names or misunderstand requests. Review every result. Supabase stores proposals and decisions separately from interaction history.

If the model is missing or times out, manual CRM features remain available. The optional Playwright AI test needs `CRM_AI_EMAIL` and `CRM_AI_PASSWORD` for a disposable account. It creates and archives a synthetic lead.

### Turn a note into a follow-up

Save “Tolong telepon kembali besok jam 3 sore WIB.” Select **Usulkan jadwal** under the note. Qwen classifies the action. The API reads the date and time from the text, using the note’s timestamp as the reference for “besok” and “lusa”. It uses the agent’s time zone unless the note says WIB, WITA or WIT.

Check the action, date, time and zone before selecting **Setujui jadwal**. The task then appears under **Follow-up**. Repeating the approval returns the same task. **Buang** closes the suggestion without scheduling anything.

The parser handles a single appointment. “Besok pagi” leaves the hour blank. Fill in missing details yourself. A past deadline cannot be approved. Apply `20261218000200_ai_schedule.sql` before using this feature.

See [portfolio scope and remaining work](docs/portfolio.md).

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

For the connected CRM browser test, start FastAPI and supply two dedicated accounts in a disposable Supabase test project. Set `CRM_TEST_EMAIL`, `CRM_TEST_PASSWORD`, `CRM_SECOND_EMAIL`, and `CRM_SECOND_PASSWORD` in the Playwright terminal. The test creates a synthetic lead, records a note, completes a follow-up, reloads the page and checks visibility from the second account. It skips when those credentials are absent.
