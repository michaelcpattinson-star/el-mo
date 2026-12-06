-- Data retention and deletion, matching the privacy notice.
-- Called by the service role only (daily Inngest job and admin deletion).

-- Generic per-IP rate limiting for endpoints that cost money (e.g. Google Places lookups).
create table api_hit (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  kind       text not null,
  created_at timestamptz not null default now()
);
create index api_hit_lookup_idx on api_hit (ip_hash, kind, created_at desc);
alter table api_hit enable row level security;
create policy admin_all on api_hit for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Daily purge. Returns how many rows of each kind were removed.
create or replace function public.purge_expired_data(now_at timestamptz default now())
returns table (check_requests int, leads int, businesses int, free_check_runs int)
language plpgsql security definer set search_path = public as $$
declare
  n_requests int; n_leads int; n_businesses int; n_runs int;
begin
  -- Hashed IPs: 30 days.
  delete from check_request where created_at < now_at - interval '30 days';
  get diagnostics n_requests = row_count;
  delete from api_hit where created_at < now_at - interval '30 days';

  -- Lead emails: 24 months after the report was asked for, unless they became a client.
  delete from lead l
  where l.created_at < now_at - interval '24 months'
    and not exists (select 1 from client c where c.business_id = l.business_id);
  get diagnostics n_leads = row_count;

  -- Free-check runs (answers cascade): 12 months, for businesses that aren't clients.
  delete from run r
  where r.type = 'free_check'
    and r.created_at < now_at - interval '12 months'
    and not exists (select 1 from client c where c.business_id = r.business_id);
  get diagnostics n_runs = row_count;

  -- Businesses with nothing left that needs them.
  delete from business b
  where b.created_at < now_at - interval '12 months'
    and not exists (select 1 from client c where c.business_id = b.id)
    and not exists (select 1 from lead l where l.business_id = b.id)
    and not exists (select 1 from run r where r.business_id = b.id);
  get diagnostics n_businesses = row_count;

  return query select n_requests, n_leads, n_businesses, n_runs;
end $$;

-- Erase a prospect on request: the lead, and the business with its free checks if it isn't a client
-- and no one else asked about it. Returns true if the business was removed too.
create or replace function public.erase_lead(target_lead uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  biz uuid;
begin
  delete from lead where id = target_lead returning business_id into biz;
  if biz is null then
    raise exception 'lead % not found', target_lead;
  end if;
  if exists (select 1 from client where business_id = biz) or exists (select 1 from lead where business_id = biz) then
    return false;
  end if;
  delete from check_request where business_id = biz;
  delete from business where id = biz; -- runs, answers, mentions and audits cascade
  return true;
end $$;

revoke all on function public.purge_expired_data(timestamptz) from public, anon, authenticated;
revoke all on function public.erase_lead(uuid) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.purge_expired_data(timestamptz) to service_role;
    grant execute on function public.erase_lead(uuid) to service_role;
  end if;
end $$;
