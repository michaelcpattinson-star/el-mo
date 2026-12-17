-- The free check for any business (local, brands, professional services), not just clinics.
-- A general check carries its own questions, assistant and profile on the run, because the
-- questions are drafted for each business rather than taken from a shared vertical template.

alter table run add column questions jsonb;
alter table run add column engines engine_id[];
alter table run add column check_profile jsonb;
alter table run add column check_key text;

comment on column run.questions is 'General free check: [{text, own}] asked on every engine. own = written by the buyer, kept out of the score. Null = use the vertical''s prompt templates.';
comment on column run.engines is 'Engines this run asks. Null = every active engine.';
comment on column run.check_profile is 'General free check: {kind, market, category, unique} as the buyer confirmed them.';
comment on column run.check_key is 'Same key = same questions, place and engine, so a recent run can be reused instead of paying again.';

create index run_check_key_idx on run (business_id, check_key, created_at desc) where check_key is not null;
