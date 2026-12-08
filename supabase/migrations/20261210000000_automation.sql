-- Less hand work per client.
-- 1. Monthly reports send themselves after a review window unless an admin holds them.
-- 2. Each month Claude drafts the client's fixes (FAQ page, Google profile text, review request,
--    outreach to the sites the AI quotes). An admin approves each one; approved drafts are emailed
--    to the client with instructions.

alter table monthly_report add column if not exists hold boolean not null default false;
alter table monthly_report add column if not exists auto_send_at timestamptz;
comment on column monthly_report.hold is 'Admin pressed Hold: the automatic send skips this report.';

create type fix_draft_kind as enum ('faq_page', 'gbp_description', 'gbp_post', 'review_request', 'outreach');
create type fix_draft_status as enum ('draft', 'approved', 'rejected');

create table fix_draft (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references client(id) on delete cascade,
  month       date not null check (extract(day from month) = 1),
  kind        fix_draft_kind not null,
  title       text not null,
  content     text not null,
  -- Why this draft, in one or two sentences, from the client's own tracking data.
  reason      text not null default '',
  status      fix_draft_status not null default 'draft',
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid references auth.users(id) on delete set null,
  emailed_at  timestamptz
);
create index fix_draft_client_idx on fix_draft (client_id, month);

alter table fix_draft enable row level security;
create policy admin_all on fix_draft for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy client_read on fix_draft for select to authenticated
  using (status = 'approved' and client_id in (select public.my_client_ids()));
