-- Drafts are scoped to one source note via the existing composite foreign key.
grant insert (agent_id, lead_id, source_interaction_id, kind, proposal)
on public.ai_artifacts to authenticated;
create policy own_ai_insert on public.ai_artifacts for insert to authenticated
with check (agent_id = (select auth.uid()) and source_interaction_id is not null
  and status = 'pending_review' and exists (
    select 1 from public.leads where id = lead_id and archived_at is null));

create function public.review_ai(artifact uuid, prospect uuid, decision text, edits jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.ai_artifacts;
begin
  select * into strict a from public.ai_artifacts
    where id = artifact and agent_id = auth.uid() and lead_id = prospect for update;
  if a.status <> 'pending_review' or decision not in ('approved','discarded') then
    raise exception 'Invalid review';
  end if;
  perform 1 from public.leads where id = prospect and agent_id = auth.uid()
    and archived_at is null for update;
  if not found then raise exception 'Lead unavailable'; end if;
  if decision = 'discarded' then
    edits := '{}'::jsonb;
  elsif a.kind = 'extraction' then
    if edits is null or jsonb_typeof(edits) <> 'object' or edits = '{}'::jsonb
      or edits - 'display_name' - 'contact' - 'stage' <> '{}'::jsonb
      or length(edits->>'display_name') > 200 or length(edits->>'contact') > 500
      then raise exception 'Invalid fields'; end if;
    update public.leads set display_name = coalesce(edits->>'display_name',display_name),
      contact = coalesce(edits->>'contact',contact), stage = coalesce(edits->>'stage',stage)
      where id = prospect and agent_id = auth.uid();
  else
    if coalesce(length(btrim(edits->>'message')),0) not between 1 and 2000
      then raise exception 'Invalid draft'; end if;
    edits := jsonb_build_object('message', edits->>'message');
  end if;
  update public.ai_artifacts set status = decision,
    proposal = proposal || jsonb_build_object('reviewed', edits) where id = artifact;
  return edits;
end $$;
revoke all on function public.review_ai(uuid,uuid,text,jsonb) from public, anon;
grant execute on function public.review_ai(uuid,uuid,text,jsonb) to authenticated;
