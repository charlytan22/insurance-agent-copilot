# Automation

The hosted demo uses Supabase Cron. Run [supabase-cron.sql](supabase-cron.sql) after the migrations to reproduce the schedule or inspect recent runs. It calls the database function every five minutes even when the API is offline.

## Using n8n instead

The workflow in `due-reminders.n8n.json` starts inactive. Once its first manual execution succeeds, unschedule the hosted job with the command at the end of the SQL file and publish the workflow.

Apply `supabase/migrations/20261217000200_due_reminder_rpc.sql`. Put `SUPABASE_SERVICE_ROLE_KEY` and a long random `REMINDER_WEBHOOK_SECRET` in the private API `.env.local`. Import the workflow into a self-hosted n8n instance. Set the HTTP node URL to the API address reachable from n8n (for npm on the same machine use `http://127.0.0.1:8012/internal/record-due-reminders`). Select a Header Auth credential on the HTTP node. Set its name to `x-reminder-secret` and its value to the shared secret. For Docker Desktop, replace the loopback host with `host.docker.internal`. Execute once manually, verify the result, then activate it. The scheduler only runs while n8n is online.

The scheduler calls a protected FastAPI endpoint every five minutes. The database function selects open, due follow-ups on active leads with opted-in owners and atomically records each event. Retries reuse the unique follow-up and due-time key. Rescheduling can create a new event at the new due time.

This integration records reminders exclusively in the app. It has no WhatsApp, email, or LLM node. The CRM retains authorization and the database retains reminder state.

Refresh the workspace after a run. An open task shows **Pengingat aktif** only when its current due time matches a recorded event. Completing or cancelling it removes it from the queue.
