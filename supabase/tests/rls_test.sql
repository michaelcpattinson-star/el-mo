-- RLS isolation test. Run against a database with the migrations applied:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Everything runs in a transaction that is rolled back.
begin;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-0000000000ad');

insert into business (id, name, town) values
  ('10000000-0000-0000-0000-00000000000a', 'Clinic A', 'Harrogate'),
  ('10000000-0000-0000-0000-00000000000b', 'Clinic B', 'Leeds');
insert into client (id, business_id) values
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b');
insert into client_user (client_id, auth_user_id, email) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'b@example.com');
insert into run (id, business_id, type) values
  ('30000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'weekly'),
  ('30000000-0000-0000-0000-00000000000f', '10000000-0000-0000-0000-00000000000a', 'free_check'),
  ('30000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', 'weekly');
insert into lead (business_id, email) values ('10000000-0000-0000-0000-00000000000a', 'prospect@example.com');
insert into monthly_report (client_id, month, data, status) values
  ('20000000-0000-0000-0000-00000000000a', '2026-11-01', '{}', 'sent'),
  ('20000000-0000-0000-0000-00000000000a', '2026-12-01', '{}', 'draft'),
  ('20000000-0000-0000-0000-00000000000b', '2026-11-01', '{}', 'sent');
insert into fix_draft (client_id, month, kind, title, content, status) values
  ('20000000-0000-0000-0000-00000000000a', '2026-11-01', 'faq_page', 'FAQ', 'x', 'approved'),
  ('20000000-0000-0000-0000-00000000000a', '2026-11-01', 'gbp_post', 'Post', 'x', 'draft'),
  ('20000000-0000-0000-0000-00000000000b', '2026-11-01', 'faq_page', 'FAQ', 'x', 'approved');
insert into purchase (business_id, amount_pence, status, email) values
  ('10000000-0000-0000-0000-00000000000b', 5000, 'paid', 'buyer@example.com'),
  ('10000000-0000-0000-0000-00000000000b', 5000, 'pending', 'buyer@example.com'),
  ('10000000-0000-0000-0000-00000000000b', 5000, 'paid', 'someone-else@example.com');

-- Client A
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
select set_config('request.jwt.claims', '{"app_metadata":{}}', true);
do $$ begin
  assert (select count(*) from business) = 1, 'client A should see exactly 1 business';
  assert (select name from business) = 'Clinic A', 'client A should see only Clinic A';
  assert (select count(*) from client) = 1, 'client A should see 1 client row';
  assert (select count(*) from run) = 1, 'client A should see only its weekly run, not free checks or B';
  assert (select count(*) from lead) = 0, 'clients must not see leads';
  assert (select count(*) from lead_overview) = 0, 'clients must not see leads through the view';
  assert (select count(*) from client_overview) = 1, 'client A should see only its own overview row';
  assert (select count(*) from check_request) = 0, 'clients must not see check requests';
  assert (select count(*) from api_hit) = 0, 'clients must not see rate limit rows';
  assert (select count(*) from monthly_report) = 1, 'client A should see only its own sent monthly report';
  assert (select count(*) from fix_draft) = 1, 'client A should see only its own approved fix drafts';
  assert (select count(*) from purchase) = 0, 'client A should see no one else''s purchases';
end $$;

-- A buyer (no client) sees their own paid purchases, matched on the email they signed in with
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
select set_config('request.jwt.claims', '{"app_metadata":{},"email":"Buyer@Example.com"}', true);
do $$ begin
  assert (select count(*) from purchase) = 1, 'buyer should see only their own paid purchase';
end $$;
do $$ begin
  update purchase set status = 'paid' where status = 'pending';
  assert not found, 'buyer must not be able to mark a purchase paid';
end $$;
do $$ begin
  begin
    insert into fix_log (client_id, title) values ('20000000-0000-0000-0000-00000000000a', 'x');
    raise exception 'client A should not be able to write fix_log';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Admin
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', true);
select set_config('request.jwt.claims', '{"app_metadata":{"role":"admin"}}', true);
do $$ begin
  assert (select count(*) from business) = 2, 'admin should see all businesses';
  assert (select count(*) from run) = 3, 'admin should see all runs';
  assert (select count(*) from lead) = 1, 'admin should see leads';
  assert (select count(*) from lead_overview) = 1, 'admin should see leads through the view';
  assert (select count(*) from client_overview) = 2, 'admin should see all clients';
  assert (select count(*) from monthly_report) = 3, 'admin should see all monthly reports, drafts included';
  assert (select count(*) from fix_draft) = 3, 'admin should see all fix drafts';
  assert (select count(*) from purchase) = 3, 'admin should see all purchases';
end $$;

reset role;
select 'RLS tests passed' as result;
rollback;
