# System architecture

Phase 1 runs as three independent pieces. The web shell reads in-memory synthetic fixtures, the FastAPI process reports health, and the Supabase project owns migrations and local seed. [PRD](PRD.md)

```mermaid
flowchart LR
    Agent[Agen] --> Web[Next.js shell]
    Web --> Fixtures[Local synthetic fixtures]
    Developer[Developer] --> Health[FastAPI health probe]
    Developer --> SQL[Supabase migration and local seed]
    Web -. future session .-> Auth[Supabase Auth]
    Web -. future CRM requests .-> Health
    Health -. future user-scoped calls .-> SQL
    Health -. future selected context .-> LLM[LLM API]
    N8N[n8n scheduler] -. future reminder trigger .-> Health
```

## Agent workflow

Solid steps show the demo. The later steps describe the target CRM workflow.

```mermaid
flowchart TD
    A[Open dashboard] --> B[Select a synthetic follow-up]
    B --> C[Read demo lead and notes]
    C -. future CRM .-> D[Create or edit a lead and log an interaction]
    D --> E{Request AI extraction?}
    E -->|Yes| F[Review and apply selected fields]
    E -->|No| G[Schedule follow-up]
    F --> G
    G --> H{Request an AI draft?}
    H -->|Yes| I[Review, edit and copy]
    H -->|No| J[Contact the prospect manually]
    I --> J
    J --> K[Record the outcome and complete follow-up]
```

## Database relationships

```mermaid
erDiagram
    AUTH_USERS ||--o| AGENT_PROFILES : has
    AGENT_PROFILES ||--o{ LEADS : owns
    LEADS ||--o{ INTERACTIONS : records
    LEADS ||--o{ FOLLOW_UPS : schedules
    LEADS ||--o{ AI_ARTIFACTS : has
    INTERACTIONS o|--o{ AI_ARTIFACTS : sources
    FOLLOW_UPS ||--o{ REMINDER_EVENTS : generates
```

Ownership is carried down the hierarchy by composite foreign keys. AI source links must match both the agent and lead. RLS scopes authenticated reads and writes to the agent. AI artifacts and reminder events are read-only to authenticated agents for this phase. A future reviewed operation must validate the agent and draft inside the write transaction. Automations use a dedicated server operation when implemented. [Automation boundary](../automation/README.md)

## Decisions

- A read-only UI fixture and a separate SQL fixture make review possible without a database. Their data sets serve different scenarios, and counts may differ.
- The first migration creates storage for every entity in the ERD. Integrations, CRM validation against real accounts, IANA timezone validation, follow-up schedule history, and reminder eligibility are application work for later milestones.
- The mobile shell uses the browser's modal dialog and CSS breakpoints. No external fonts, tracking, generated images, or third-party runtime calls are needed to render the demo.
- One agent account owns a private dataset. Team sharing would need a workspace and membership model. Signup is disabled in the local config, and the seed users are credentialless authorization fixtures.
