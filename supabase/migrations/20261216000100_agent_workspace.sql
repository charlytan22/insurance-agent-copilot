-- Provision pilot accounts created through Supabase Auth.
create function public.provision_agent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    insert into public.agent_profiles (id) values (new.id) on conflict do nothing;
    return new;
end;
$$;
revoke all on function public.provision_agent() from public, anon, authenticated;
create trigger provision_agent after insert on auth.users
for each row execute function public.provision_agent();
insert into public.agent_profiles (id) select id from auth.users on conflict do nothing;

create table public.follow_up_reschedules (
    id bigint generated always as identity primary key,
    agent_id uuid not null,
    follow_up_id uuid not null,
    previous_due_at timestamptz not null,
    new_due_at timestamptz not null,
    changed_at timestamptz not null default now(),
    foreign key (agent_id, follow_up_id) references public.follow_ups(agent_id,id) on delete cascade
);
alter table public.follow_up_reschedules enable row level security;
revoke all on public.follow_up_reschedules from public, anon, authenticated;
grant select on public.follow_up_reschedules to authenticated;
create policy own_schedule_history on public.follow_up_reschedules for select
to authenticated using (agent_id = (select auth.uid()));

create function public.record_reschedule() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    insert into public.follow_up_reschedules(agent_id, follow_up_id, previous_due_at, new_due_at)
    values (new.agent_id, new.id, old.due_at, new.due_at);
    return new;
end;
$$;
revoke all on function public.record_reschedule() from public, anon, authenticated;
create trigger record_reschedule after update of due_at on public.follow_ups
for each row when (old.due_at is distinct from new.due_at)
execute function public.record_reschedule();

-- Recheck eligibility on writes, including a schedule form opened before an archive.
create function public.require_active_lead() returns trigger
language plpgsql set search_path = '' as $$
begin
    perform 1 from public.leads
    where id = new.lead_id and agent_id = new.agent_id and archived_at is null
    for share;
    if not found then
        raise exception 'Lead is unavailable for scheduling' using errcode = '23514';
    end if;
    return new;
end;
$$;
create trigger schedule_active_lead before insert or update of due_at on public.follow_ups
for each row when (current_user = 'authenticated') execute function public.require_active_lead();
