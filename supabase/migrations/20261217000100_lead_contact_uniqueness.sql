-- Preserve older duplicate records in the archive. The oldest active record stays visible.
with ranked as (
    select id, row_number() over (
        partition by agent_id, lower(btrim(contact)) order by created_at, id
    ) as position
    from public.leads
    where archived_at is null and contact is not null
)
update public.leads as lead
set archived_at = now()
from ranked
where lead.id = ranked.id and ranked.position > 1;

create unique index leads_active_contact_unique
on public.leads (agent_id, lower(btrim(contact)))
where archived_at is null and contact is not null;
