-- Synthetic local fixtures. Users exist for ownership and RLS tests without login credentials.
insert into auth.users (id, aud, role, email, created_at, updated_at) values
    ('00000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
     'agent-one@example.invalid', now(), now()),
    ('00000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
     'agent-two@example.invalid', now(), now())
on conflict (id) do nothing;

insert into public.agent_profiles (id, timezone) values
    ('00000000-0000-4000-8000-000000000001', 'Asia/Jakarta'),
    ('00000000-0000-4000-8000-000000000002', 'UTC')
on conflict (id) do update set timezone = excluded.timezone;

insert into public.leads (id, agent_id, display_name, stage, archived_at) values
    ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Nadia Aruna', 'in_discussion', null),
    ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Bima Pradana', 'contacted', null),
    ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'Dewi Kirana', 'new', null),
    ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Raka Wibawa', 'won', null),
    ('10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'Sinta Laras', 'lost', null),
    ('10000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', 'Maya Soraya', 'contacted', now() - interval '7 days'),
    ('10000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000002', 'Ari Dananjaya', 'new', null)
on conflict (id) do nothing;

with fixture (id, lead_id, days_ago, channel, body) as (
    values
        ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 2, 'phone', 'Meminta konfirmasi agenda percakapan berikutnya.'),
        ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 4, 'note', 'Catatan awal. Jadwal percakapan akan dikonfirmasi bersama.'),
        ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 3, 'whatsapp', 'Agen mencatat balasan secara manual.'),
        ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000007', 1, 'note', 'Contoh catatan untuk akun agen kedua.')
)
insert into public.interactions (id, agent_id, lead_id, occurred_at, channel, body)
select fixture.id::uuid, lead.agent_id, lead.id, now() - make_interval(days => fixture.days_ago),
       fixture.channel, fixture.body
from fixture join public.leads as lead on lead.id = fixture.lead_id::uuid
on conflict (id) do nothing;

with fixture (id, lead_id, day_offset, title, status) as (
    values
        ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', -1, 'Konfirmasi agenda percakapan', 'open'),
        ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 0, 'Cek waktu yang cocok untuk telepon', 'open'),
        ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 1, 'Hubungi prospek untuk perkenalan', 'open'),
        ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', -3, 'Catat hasil percakapan', 'completed'),
        ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', -1, 'Batalkan jadwal lama', 'cancelled'),
        ('30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', -2, 'Jadwal sebelum lead diarsipkan', 'open'),
        ('30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 0, 'Tugas milik akun kedua', 'open')
), timed as (
    select fixture.*, lead.agent_id, lead.id as actual_lead_id,
        (((now() at time zone profile.timezone)::date + day_offset) + time '14:00')
            at time zone profile.timezone as fixture_due_at
    from fixture
    join public.leads as lead on lead.id = fixture.lead_id::uuid
    join public.agent_profiles as profile on profile.id = lead.agent_id
)
insert into public.follow_ups (id, agent_id, lead_id, title, due_at, status, completed_at)
select id::uuid, agent_id, actual_lead_id, title, fixture_due_at, status,
       case when status = 'completed' then fixture_due_at - interval '30 minutes' end
from timed
on conflict (id) do nothing;

insert into public.ai_artifacts (id, agent_id, lead_id, source_interaction_id, kind, proposal) values
    ('40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001',
     '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
     'extraction', '{"next_action":"Konfirmasi agenda percakapan"}')
on conflict (id) do nothing;

insert into public.reminder_events (id, agent_id, follow_up_id, scheduled_for)
select '50000000-0000-4000-8000-000000000001', agent_id, id, due_at
from public.follow_ups where id = '30000000-0000-4000-8000-000000000001'
on conflict do nothing;
