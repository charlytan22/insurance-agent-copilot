# Portfolio scope

The demo follows one independent agent from a first conversation to a completed follow-up. The original [PRD](PRD.md) lists acceptance criteria. This page tracks the implementation.

## What to show

1. Open the synthetic dashboard, then sign in to show account data.
2. Create a fictional prospect, move it in Pipeline and save an interaction.
3. Review extracted fields, schedule a callback from the note and edit a contextual draft. Only the agent can approve changes. Copying a draft does not send it.
4. Open Follow-up, reschedule or complete a task, then check Overview and Analytics. Change the agent’s time zone or reminder preference in Settings.

The API runs Qwen locally. Supabase stores notes, proposals, decisions and tasks. Supabase Cron checks reminders every five minutes. The n8n workflow is an alternative and remains inactive on the demo.

## Before publishing a portfolio release

- Run the current two-account integration test with disposable accounts and verify that another agent cannot approve a proposal. Record the result in the release notes.
- Finish the date filter for Analytics and check totals across local midnight. Current totals cover all time.
- Add explicit loading and retry states to the dashboard and pipeline. Check keyboard navigation and mobile layouts with long notes.
- Record a short walkthrough with synthetic data. Include setup, screenshots and known limitations in the release. A public demo needs a host for inference or a clearly labeled demo mode.

The MVP excludes automatic WhatsApp delivery, insurance advice, claims processing, payments, a customer portal and team collaboration.
