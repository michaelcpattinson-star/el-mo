-- Paid "full check" (£50, "How you compare"): bought with Stripe Checkout from a free check's results.
-- It asks the free check's questions on every assistant. Buyers get a login (emailed sign-in link,
-- no password) and see their reports at /account.

alter type run_type add value if not exists 'full_check';

create type purchase_status as enum ('pending', 'paid', 'refunded');

create table purchase (
  id                 uuid primary key default gen_random_uuid(),
  product            text not null default 'full_check',
  -- The free check it was bought from. Kept when the free check is deleted by data retention.
  free_run_id        uuid references run(id) on delete set null,
  business_id        uuid not null references business(id) on delete cascade,
  status             purchase_status not null default 'pending',
  amount_pence       integer not null,
  currency           text not null default 'gbp',
  stripe_session_id  text unique,
  stripe_payment_id  text,
  -- From Stripe Checkout. The buyer's login uses the same address, so they see their own purchases.
  email              text,
  paid_run_id        uuid references run(id) on delete set null,
  created_at         timestamptz not null default now(),
  paid_at            timestamptz
);
create index purchase_free_run_idx on purchase (free_run_id);
create index purchase_email_idx on purchase (lower(email));

comment on table purchase is 'One-off paid reports bought with Stripe Checkout. Pending until Stripe confirms payment.';
comment on column purchase.paid_run_id is 'The full_check run started once payment was confirmed.';

alter table purchase enable row level security;
create policy admin_all on purchase for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- A buyer reads their own paid purchases, matched on the email they signed in with.
create policy buyer_read on purchase for select to authenticated
  using (status = 'paid' and lower(email) = lower(auth.jwt() ->> 'email'));
