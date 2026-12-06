-- Read-only views for the admin panel and client dashboard.
-- security_invoker = true means the caller's row-level security applies, so clients can't read others' data.

create view lead_overview with (security_invoker = true) as
select
  l.id,
  l.email,
  l.marketing_consent,
  l.status,
  l.created_at,
  b.id as business_id,
  b.name as business_name,
  b.town,
  b.website,
  fc.run_id,
  fc.score,
  fc.mention_rate,
  exists (select 1 from client c where c.business_id = b.id) as is_client
from lead l
join business b on b.id = l.business_id
left join lateral (
  select r.id as run_id, s.score, s.mention_rate
  from run r
  left join score_snapshot s on s.run_id = r.id and s.engine is null
  where r.business_id = b.id and r.type = 'free_check'
  order by r.created_at desc
  limit 1
) fc on true;

create view client_overview with (security_invoker = true) as
select
  c.id,
  c.plan,
  c.status,
  c.started_at,
  b.id as business_id,
  b.name as business_name,
  b.town,
  lr.run_id as last_run_id,
  lr.finished_at as last_run_at,
  lr.score as last_score,
  lr.mention_rate as last_mention_rate,
  coalesce((
    select sum(r.api_cost_pence) from run r
    where r.business_id = b.id and r.created_at >= date_trunc('month', now())
  ), 0)::int as cost_this_month_pence
from client c
join business b on b.id = c.business_id
left join lateral (
  select r.id as run_id, r.finished_at, s.score, s.mention_rate
  from run r
  left join score_snapshot s on s.run_id = r.id and s.engine is null
  where r.business_id = b.id and r.type in ('baseline', 'weekly') and r.status in ('completed', 'partial')
  order by r.created_at desc
  limit 1
) lr on true;

-- Score history for charts: one row per tracking run and engine (engine null = overall).
create view score_history with (security_invoker = true) as
select
  r.business_id,
  r.id as run_id,
  r.type,
  coalesce(r.finished_at, r.created_at) as run_at,
  s.engine,
  s.score,
  s.mention_rate,
  s.answers_ok
from run r
join score_snapshot s on s.run_id = r.id
where r.type in ('baseline', 'weekly') and r.status in ('completed', 'partial');

grant select on lead_overview, client_overview, score_history to authenticated;
