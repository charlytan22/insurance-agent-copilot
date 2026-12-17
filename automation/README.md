# Automation

Phase 2 includes an importable, inactive n8n workflow in `due-reminders.n8n.json`.

Apply `supabase/migrations/20261217000200_due_reminder_rpc.sql`. Put `SUPABASE_SERVICE_ROLE_KEY` and a long random `REMINDER_WEBHOOK_SECRET` in the private API `.env.local`. Import the workflow into a self-hosted n8n instance. Set the HTTP node URL to the API address reachable from n8n (for npm on the same machine use `http://127.0.0.1:8012/internal/record-due-reminders`). Replace the placeholder header with the same secret, preferably using an n8n credential before exporting the workflow. Execute once manually, verify the result, then activate it. The scheduler only runs while n8n is online.

The scheduler calls a protected FastAPI endpoint every five minutes. The database function selects open, due follow-ups on active leads with opted-in owners and atomically records each event. Retries reuse the unique follow-up and due-time key. Rescheduling can create a new event at the new due time.

This integration records reminders exclusively in the app. It has no WhatsApp, email, or LLM node. The CRM retains authorization and the database retains reminder state.
