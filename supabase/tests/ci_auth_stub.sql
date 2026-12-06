-- CI only: minimal stand-in for the Supabase auth schema and roles so migrations and RLS tests run on plain Postgres.
create schema auth;
create table auth.users (id uuid primary key);
create role authenticated; create role anon;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
grant usage on schema public to authenticated, anon;
grant all on all tables in schema public to authenticated;
