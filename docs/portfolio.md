# Portfolio scope

The demo follows one independent agent from a first conversation to a completed follow-up. The original [PRD](PRD.md) lists acceptance criteria. This page tracks the implementation.

## What to show

1. Open the synthetic dashboard, then sign in to show account data.
2. Create a fictional prospect, move it in Pipeline and save an interaction.
3. Review extracted fields, schedule a callback from the note and edit a contextual draft. Only the agent can approve changes. Copying a draft does not send it.
4. Open Follow-up, reschedule or complete a task, then check Overview and Analytics. Change the agent’s time zone or reminder preference in Settings.

The API runs Qwen locally. Supabase stores notes, proposals, decisions and tasks. Supabase Cron checks reminders every five minutes. The n8n workflow is an alternative and remains inactive on the demo.

## Portfolio material

[Cover](media/cover.png) · [Screenshots](../README.md#inside-the-workspace) · [Walkthrough](media/walkthrough.webm)

The recording uses the production frontend with a local fixture server. All names, counts and proposals are synthetic. The signed-out demo works locally without keys. The connected workspace needs FastAPI and Supabase. AI features also need the local model.

## Verification

- Run the [local checks](../README.md#run-the-checks). The API suite covers midnight in Jakarta at the turn of the year.
- The [integration workflow](../.github/workflows/crm.yml) starts Supabase and creates two disposable users. It checks database permissions and exercises the CRM in Chromium. Local model inference and the optional demo account have separate test prerequisites.
- Check keyboard access at 375 px and try a long note on the review screen. Check recovery after an API outage on Overview and Pipeline.
- Analytics uses paged queries and counts records in FastAPI. This keeps the dashboard logic simple for a small account. Move aggregation into PostgreSQL if account sizes grow.

The MVP excludes automatic WhatsApp delivery, insurance advice, claims processing, payments, a customer portal and team collaboration.
