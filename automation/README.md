# Automation

Phase 1 defines the boundary for an internal reminder workflow. It ships without an active n8n workflow.

In the planned implementation, a scheduler calls a dedicated authenticated FastAPI endpoint. The API selects open follow-ups that are due, with active leads and opted-in owners. It records the in-app event once per follow-up and scheduled time. Retries reuse that uniqueness key. A transactional eligibility check handles cancellation, archiving, and rescheduling before the record is created.

This integration records reminders exclusively in the app. It has no WhatsApp, email, or LLM node. The CRM retains authorization and the database retains reminder state.
