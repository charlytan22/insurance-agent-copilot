-- One approval and one follow-up in the same transaction.
create function public.approve_schedule(artifact uuid, prospect uuid, task_title text, deadline timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  a public.ai_artifacts;
  task uuid;
begin
  perform 1 from public.leads where id = prospect and agent_id = auth.uid()
    and archived_at is null for update;
  if not found then raise exception 'Lead unavailable'; end if;
  select * into strict a from public.ai_artifacts
    where id = artifact and agent_id = auth.uid() and lead_id = prospect
      and kind = 'extraction' and proposal ? 'schedule' for update;
  if a.status = 'approved' then return (a.proposal->'reviewed'->>'task_id')::uuid; end if;
  if a.status <> 'pending_review' or coalesce(length(btrim(task_title)),0) not between 1 and 300
    or deadline is null or not isfinite(deadline) or deadline <= now()
    then raise exception 'Invalid schedule'; end if;
  if exists (select from public.follow_ups where lead_id = prospect and agent_id = auth.uid()
    and status = 'open' and due_at = deadline and lower(title) = lower(btrim(task_title)))
    then raise exception 'Duplicate schedule'; end if;
  insert into public.follow_ups(agent_id,lead_id,title,due_at)
    values(auth.uid(),prospect,btrim(task_title),deadline) returning id into task;
  update public.ai_artifacts set status = 'approved', proposal = proposal ||
    jsonb_build_object('reviewed',jsonb_build_object('task_id',task,'title',btrim(task_title),'due_at',deadline))
    where id = artifact;
  return task;
end $$;
revoke all on function public.approve_schedule(uuid,uuid,text,timestamptz) from public, anon;
grant execute on function public.approve_schedule(uuid,uuid,text,timestamptz) to authenticated;
