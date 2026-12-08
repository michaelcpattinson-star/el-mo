-- Ask Claude and Grok as well, and keep the web searches each assistant ran before it answered.
-- The searches show what the assistant was really looking for ("private dentist Harrogate reviews"),
-- which is what client pages should answer.
alter type engine_id add value if not exists 'claude';
alter type engine_id add value if not exists 'grok';

alter table answer add column if not exists search_queries text[] not null default '{}';
comment on column answer.search_queries is 'Web searches the engine ran before answering, as reported by its API. Empty when the API does not say.';
