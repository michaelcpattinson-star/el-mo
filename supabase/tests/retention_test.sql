-- Retention and erasure test. Runs in a transaction that is rolled back.
begin;

insert into business (id, name, town, created_at) values
  ('a0000000-0000-0000-0000-000000000001', 'Old prospect', 'Leeds', now() - interval '2 years'),
  ('a0000000-0000-0000-0000-000000000002', 'Old client', 'Leeds', now() - interval '2 years'),
  ('a0000000-0000-0000-0000-000000000003', 'Recent prospect', 'York', now() - interval '1 month'),
  ('a0000000-0000-0000-0000-000000000004', 'Shared prospect', 'York', now() - interval '1 month');
insert into client (business_id) values ('a0000000-0000-0000-0000-000000000002');
insert into lead (id, business_id, email, created_at) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'old@example.com', now() - interval '25 months'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'client@example.com', now() - interval '25 months'),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'recent@example.com', now() - interval '1 month'),
  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000004', 'one@example.com', now()),
  ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000004', 'two@example.com', now());
insert into run (business_id, type, created_at) values
  ('a0000000-0000-0000-0000-000000000001', 'free_check', now() - interval '13 months'),
  ('a0000000-0000-0000-0000-000000000002', 'free_check', now() - interval '13 months'),
  ('a0000000-0000-0000-0000-000000000003', 'free_check', now() - interval '1 month');
insert into check_request (ip_hash, created_at) values ('old', now() - interval '31 days'), ('new', now() - interval '1 day');
insert into api_hit (ip_hash, kind, created_at) values ('old', 'places', now() - interval '31 days'), ('new', 'places', now());

do $$
declare r record;
begin
  select * into r from purge_expired_data();
  assert r.check_requests = 1, format('expected 1 old check request purged, got %s', r.check_requests);
  assert r.leads = 1, format('expected only the old non-client lead purged, got %s', r.leads);
  assert r.free_check_runs = 1, format('expected only the old non-client free check purged, got %s', r.free_check_runs);
  assert r.businesses = 1, format('expected the old prospect business purged, got %s', r.businesses);
  assert not exists (select 1 from business where id = 'a0000000-0000-0000-0000-000000000001'), 'old prospect should be gone';
  assert exists (select 1 from lead where id = 'b0000000-0000-0000-0000-000000000002'), 'client lead must be kept';
  assert (select count(*) from run where business_id = 'a0000000-0000-0000-0000-000000000002') = 1, 'client free check must be kept';
  assert exists (select 1 from check_request where ip_hash = 'new'), 'recent check request must be kept';
  assert (select array_agg(ip_hash) from api_hit) = array['new'], 'only recent api hits should remain';

  -- Erasure: a lone prospect takes its business and runs with it.
  assert erase_lead('b0000000-0000-0000-0000-000000000003') = true, 'lone prospect business should be erased';
  assert not exists (select 1 from business where id = 'a0000000-0000-0000-0000-000000000003'), 'business should be gone';
  assert not exists (select 1 from run where business_id = 'a0000000-0000-0000-0000-000000000003'), 'runs should cascade';
  -- A business someone else also asked about stays.
  assert erase_lead('b0000000-0000-0000-0000-000000000004') = false, 'shared business should be kept';
  assert exists (select 1 from business where id = 'a0000000-0000-0000-0000-000000000004'), 'shared business should remain';
  assert not exists (select 1 from lead where id = 'b0000000-0000-0000-0000-000000000004'), 'lead should be gone';
end $$;

-- Clients and anonymous users can't call these.
set local role authenticated;
do $$ begin
  begin
    perform purge_expired_data();
    assert false, 'authenticated users must not run the purge';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
