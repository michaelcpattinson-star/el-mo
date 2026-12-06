-- Monthly client email report (F5). Drafted on the 1st, edited and sent by an admin.
create type monthly_report_status as enum ('draft', 'sent');

create table monthly_report (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references client(id) on delete cascade,
  month      date not null check (extract(day from month) = 1),
  intro      text not null default '',
  actions    text[] not null default '{}',
  data       jsonb not null,
  status     monthly_report_status not null default 'draft',
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  unique (client_id, month)
);

alter table monthly_report enable row level security;
create policy admin_all on monthly_report for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy client_read on monthly_report for select to authenticated
  using (status = 'sent' and client_id in (select public.my_client_ids()));
