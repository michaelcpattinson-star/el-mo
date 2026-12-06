-- Free check support: rate limiting and fast cache lookups.

-- One row per free check request. IPs are stored only as salted SHA-256 hashes.
create table check_request (
  id          uuid primary key default gen_random_uuid(),
  ip_hash     text not null,
  business_id uuid references business(id) on delete set null,
  run_id      uuid references run(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index check_request_ip_created_idx on check_request (ip_hash, created_at desc);

alter table check_request enable row level security;
create policy admin_all on check_request for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Speeds up "free check for this business in the last 7 days" and "spend today".
create index run_type_created_idx on run (type, created_at desc);
