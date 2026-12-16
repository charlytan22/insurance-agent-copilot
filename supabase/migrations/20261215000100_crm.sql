create table public.agent_profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    timezone text not null default 'UTC' check (btrim(timezone) <> ''),
    reminders_enabled boolean not null default true,
    created_at timestamptz not null default now()
);

create table public.leads (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references public.agent_profiles (id) on delete cascade,
    display_name text not null check (btrim(display_name) <> ''),
    contact text check (btrim(contact) <> ''),
    stage text not null default 'new'
        check (stage in ('new', 'contacted', 'in_discussion', 'won', 'lost')),
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    unique (agent_id, id)
);

create table public.interactions (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null,
    lead_id uuid not null,
    occurred_at timestamptz not null,
    channel text not null check (channel in ('phone', 'whatsapp', 'email', 'in_person', 'note')),
    body text not null check (btrim(body) <> ''),
    created_at timestamptz not null default now(),
    unique (agent_id, lead_id, id),
    foreign key (agent_id, lead_id) references public.leads (agent_id, id) on delete cascade
);

create table public.follow_ups (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null,
    lead_id uuid not null,
    title text not null check (btrim(title) <> ''),
    due_at timestamptz not null,
    status text not null default 'open' check (status in ('open', 'completed', 'cancelled')),
    completed_at timestamptz,
    created_at timestamptz not null default now(),
    check ((status = 'completed') = (completed_at is not null)),
    unique (agent_id, id),
    foreign key (agent_id, lead_id) references public.leads (agent_id, id) on delete cascade
);

create table public.ai_artifacts (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null,
    lead_id uuid not null,
    source_interaction_id uuid,
    kind text not null check (kind in ('extraction', 'message_draft')),
    status text not null default 'pending_review'
        check (status in ('pending_review', 'approved', 'discarded')),
    proposal jsonb not null check (jsonb_typeof(proposal) = 'object'),
    created_at timestamptz not null default now(),
    foreign key (agent_id, lead_id) references public.leads (agent_id, id) on delete cascade,
    foreign key (agent_id, lead_id, source_interaction_id)
        references public.interactions (agent_id, lead_id, id)
        on delete set null (source_interaction_id)
);

create table public.reminder_events (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null,
    follow_up_id uuid not null,
    scheduled_for timestamptz not null,
    created_at timestamptz not null default now(),
    unique (agent_id, follow_up_id, scheduled_for),
    foreign key (agent_id, follow_up_id)
        references public.follow_ups (agent_id, id) on delete cascade
);

create index leads_active_stage_idx on public.leads (agent_id, stage, created_at)
    where archived_at is null;
create index interactions_timeline_idx on public.interactions (agent_id, lead_id, occurred_at desc);
create index follow_ups_lead_idx on public.follow_ups (agent_id, lead_id);
create index follow_ups_open_idx on public.follow_ups (agent_id, due_at) where status = 'open';
create index follow_ups_scheduler_idx on public.follow_ups (due_at) where status = 'open';
create index ai_artifacts_lead_idx on public.ai_artifacts (agent_id, lead_id, source_interaction_id);

alter table public.agent_profiles enable row level security;
alter table public.leads enable row level security;
alter table public.interactions enable row level security;
alter table public.follow_ups enable row level security;
alter table public.ai_artifacts enable row level security;
alter table public.reminder_events enable row level security;

create policy agent_profiles_own on public.agent_profiles
    for all to authenticated using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);
create policy leads_own on public.leads
    for all to authenticated using ((select auth.uid()) = agent_id)
    with check ((select auth.uid()) = agent_id);
create policy interactions_own on public.interactions
    for all to authenticated using ((select auth.uid()) = agent_id)
    with check ((select auth.uid()) = agent_id);
create policy follow_ups_own on public.follow_ups
    for all to authenticated using ((select auth.uid()) = agent_id)
    with check ((select auth.uid()) = agent_id);
create policy ai_artifacts_own on public.ai_artifacts
    for select to authenticated using ((select auth.uid()) = agent_id);
create policy reminder_events_own on public.reminder_events
    for select to authenticated using ((select auth.uid()) = agent_id);

revoke all on public.agent_profiles, public.leads, public.interactions, public.follow_ups,
    public.ai_artifacts, public.reminder_events from public, anon, authenticated;
grant select, insert on public.agent_profiles, public.leads, public.interactions,
    public.follow_ups to authenticated;
grant update (timezone, reminders_enabled) on public.agent_profiles to authenticated;
grant update (display_name, contact, stage, archived_at) on public.leads to authenticated;
grant update (title, due_at, status, completed_at) on public.follow_ups to authenticated;
grant select on public.ai_artifacts, public.reminder_events to authenticated;
grant select, insert, update, delete on public.agent_profiles, public.leads, public.interactions,
    public.follow_ups, public.ai_artifacts, public.reminder_events to service_role;
