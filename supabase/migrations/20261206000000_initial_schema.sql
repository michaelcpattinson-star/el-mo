-- Initial schema for the AI visibility service. See docs/ARCHITECTURE.md "Data Model".

create extension if not exists "pgcrypto";

-- Enums ---------------------------------------------------------------------
create type client_status as enum ('active', 'paused', 'cancelled');
create type lead_status   as enum ('new', 'contacted', 'call_booked', 'won', 'lost');
create type run_type      as enum ('free_check', 'baseline', 'weekly');
create type run_status    as enum ('queued', 'running', 'completed', 'partial', 'failed');
create type engine_id     as enum ('openai', 'gemini', 'perplexity');
create type answer_status as enum ('ok', 'error', 'refused');

-- Core tables ---------------------------------------------------------------
create table business (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  place_id      text unique,
  address       text,
  town          text not null,
  postcode      text,
  lat           double precision,
  lng           double precision,
  website       text,
  phone         text,
  vertical      text not null default 'dental_aesthetics',
  google_rating numeric(2,1),
  review_count  integer,
  created_at    timestamptz not null default now()
);

create table lead (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references business(id) on delete cascade,
  email             text not null,
  marketing_consent boolean not null default false,
  consent_at        timestamptz,
  source            text,
  status            lead_status not null default 'new',
  created_at        timestamptz not null default now(),
  constraint consent_has_timestamp check (not marketing_consent or consent_at is not null)
);

create table client (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null unique references business(id) on delete restrict,
  plan               text not null default 'starter',
  status             client_status not null default 'active',
  stripe_customer_id text unique,
  started_at         timestamptz not null default now()
);

create table client_user (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references client(id) on delete cascade,
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  email        text not null
);

create table competitor (
  id        uuid primary key default gen_random_uuid(),
  client_id uuid not null references client(id) on delete cascade,
  name      text not null,
  website   text,
  place_id  text
);

-- client_id null = a vertical template shared by all businesses in that vertical
create table prompt (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid references client(id) on delete cascade,
  vertical      text not null default 'dental_aesthetics',
  kind          text not null check (kind in ('free_check', 'tracking')),
  template_text text not null,
  rendered_text text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table run (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references business(id) on delete cascade,
  type           run_type not null,
  status         run_status not null default 'queued',
  started_at     timestamptz,
  finished_at    timestamptz,
  api_cost_pence integer not null default 0,
  created_at     timestamptz not null default now()
);
create index run_business_created_idx on run (business_id, created_at desc);

create table answer (
  id            uuid primary key default gen_random_uuid(),
  run_id        uuid not null references run(id) on delete cascade,
  prompt_id     uuid references prompt(id) on delete set null,
  prompt_text   text not null,
  engine        engine_id not null,
  model_version text,
  raw_text      text,
  citations     jsonb not null default '[]'::jsonb,
  status        answer_status not null,
  error         text,
  cost_pence    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index answer_run_idx on answer (run_id);

create table mention (
  id                  uuid primary key default gen_random_uuid(),
  answer_id           uuid not null references answer(id) on delete cascade,
  entity_name         text not null,
  matched_business_id uuid references business(id) on delete set null,
  is_target           boolean not null default false,
  position            integer not null check (position >= 1)
);
create index mention_answer_idx on mention (answer_id);

-- engine null = overall score for the run
create table score_snapshot (
  id           uuid primary key default gen_random_uuid(),
  run_id       uuid not null references run(id) on delete cascade,
  engine       engine_id,
  mention_rate numeric(5,4) not null check (mention_rate between 0 and 1),
  score        numeric(5,2) not null check (score between 0 and 100),
  answers_ok   integer not null,
  answers_total integer not null,
  constraint score_snapshot_run_engine_key unique nulls not distinct (run_id, engine)
);

create table audit (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references business(id) on delete cascade,
  run_id      uuid references run(id) on delete set null,
  checks      jsonb not null default '{}'::jsonb,
  fixes       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

create table fix_log (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references client(id) on delete cascade,
  template_key text,
  title        text not null,
  notes        text,
  done_at      timestamptz not null default now(),
  created_by   uuid references auth.users(id) on delete set null
);

-- Row-level security --------------------------------------------------------
-- The service role (server, Inngest jobs) bypasses RLS. Client users see only
-- rows linked to their own client. Admins (app_metadata.role = 'admin') see all.
-- Public free-check pages are served by the server with the service role, so
-- anonymous users get no direct table access.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.my_client_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select client_id from client_user where auth_user_id = auth.uid();
$$;

create or replace function public.my_business_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select c.business_id from client c where c.id in (select public.my_client_ids());
$$;

alter table business       enable row level security;
alter table lead           enable row level security;
alter table client         enable row level security;
alter table client_user    enable row level security;
alter table competitor     enable row level security;
alter table prompt         enable row level security;
alter table run            enable row level security;
alter table answer         enable row level security;
alter table mention        enable row level security;
alter table score_snapshot enable row level security;
alter table audit          enable row level security;
alter table fix_log        enable row level security;

-- Admin: full access everywhere
do $$
declare t text;
begin
  foreach t in array array['business','lead','client','client_user','competitor','prompt',
                           'run','answer','mention','score_snapshot','audit','fix_log']
  loop
    execute format('create policy admin_all on %I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Client users: read-only access to their own data
create policy client_read on business for select to authenticated
  using (id in (select public.my_business_ids()));
create policy client_read on client for select to authenticated
  using (id in (select public.my_client_ids()));
create policy client_read on client_user for select to authenticated
  using (auth_user_id = auth.uid());
create policy client_read on competitor for select to authenticated
  using (client_id in (select public.my_client_ids()));
create policy client_read on prompt for select to authenticated
  using (client_id in (select public.my_client_ids()));
create policy client_read on run for select to authenticated
  using (business_id in (select public.my_business_ids()) and type <> 'free_check');
create policy client_read on answer for select to authenticated
  using (run_id in (select id from run where business_id in (select public.my_business_ids()) and type <> 'free_check'));
create policy client_read on mention for select to authenticated
  using (answer_id in (select a.id from answer a join run r on r.id = a.run_id
                       where r.business_id in (select public.my_business_ids()) and r.type <> 'free_check'));
create policy client_read on score_snapshot for select to authenticated
  using (run_id in (select id from run where business_id in (select public.my_business_ids()) and type <> 'free_check'));
create policy client_read on audit for select to authenticated
  using (business_id in (select public.my_business_ids()));
create policy client_read on fix_log for select to authenticated
  using (client_id in (select public.my_client_ids()));
-- lead: no client policy. Leads are admin-only.
