-- Atomic eligibility check and insert; repeated scheduler calls are harmless.
create function public.record_due_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare inserted_count integer;
begin
  insert into public.reminder_events (agent_id, follow_up_id, scheduled_for)
  select task.agent_id, task.id, task.due_at
  from public.follow_ups task
  join public.leads lead on lead.id = task.lead_id and lead.agent_id = task.agent_id
  join public.agent_profiles profile on profile.id = task.agent_id
  where task.status = 'open' and task.due_at <= now()
    and lead.archived_at is null and profile.reminders_enabled
  on conflict (agent_id, follow_up_id, scheduled_for) do nothing;
  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;
revoke all on function public.record_due_reminders() from public, anon, authenticated;
grant execute on function public.record_due_reminders() to service_role;
