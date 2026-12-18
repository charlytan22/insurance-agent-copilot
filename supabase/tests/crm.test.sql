begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(14);
select is((select count(*) from public.agent_profiles), 2::bigint, 'two synthetic profiles');
select is((select count(distinct stage) from public.leads), 5::bigint, 'all stages represented');

set local role authenticated;
set local "request.jwt.claim.sub" = '00000000-0000-4000-8000-000000000001';
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is((select count(*) from public.agent_profiles), 1::bigint, 'profile scope is private');
select is((select count(*) from public.leads), 6::bigint, 'first agent sees own leads only');
select is((select count(*) from public.interactions), 3::bigint, 'first agent sees own interactions only');
select is((select count(*) from public.follow_ups), 6::bigint, 'first agent sees own follow-ups only');
select is((select count(*) from public.reminder_events), 1::bigint, 'owner can see scheduler record');
select throws_ok(
    $$insert into public.leads (agent_id, display_name)
        values ('00000000-0000-4000-8000-000000000002', 'Cross-owner fixture')$$,
    '42501', null, 'cannot create a lead as another owner'
);
select throws_ok(
    $$insert into public.interactions (agent_id, lead_id, channel, occurred_at, body)
        values ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000007',
                'note', now(), 'Cross-owner fixture')$$,
    '23503', null, 'cannot attach an interaction to another owner lead'
);
select throws_ok(
    $$update public.follow_ups set status = 'completed' where id = '30000000-0000-4000-8000-000000000001'$$,
    '23514', null, 'completion requires a timestamp'
);

set local "request.jwt.claim.sub" = '00000000-0000-4000-8000-000000000002';
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';

select is((select count(*) from public.leads), 1::bigint, 'second agent sees own lead only');
select is((select count(*) from public.ai_artifacts), 0::bigint, 'second agent cannot see first agent AI artefact');

select throws_ok(
    $$select public.review_ai('40000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001', 'approved', '{"stage":"won"}'::jsonb)$$,
    'P0002', null, 'second agent cannot approve first agent proposal'
);

reset role;
set local role anon;
select throws_ok(
    $$select * from public.leads$$,
    '42501', null, 'anonymous role has no lead access'
);
reset role;

select * from finish();
rollback;
