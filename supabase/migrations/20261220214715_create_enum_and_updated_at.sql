-- Migration 1: shared foundations
--   * reading_status enum (BLUEPRINT §5.3)
--   * set_updated_at() trigger function (BLUEPRINT §5.6)
-- Tables and their triggers are created in later migrations.

-- 1. The four allowed reading statuses.
create type public.reading_status as enum (
  'want_to_read',
  'currently_reading',
  'read',
  'dnf'
);

-- 2. Trigger function: stamp updated_at on every UPDATE.
--    search_path is pinned to empty so the function can never be tricked
--    into calling a look-alike object from another schema. now() lives in
--    pg_catalog, which Postgres always searches, so it still resolves.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Hardening: this function is only meant to be fired by triggers,
--    never called directly through the API.
--    Revoking EXECUTE does not stop triggers from using it: Postgres only
--    checks that privilege when a trigger is created (by the migration
--    owner), not each time it fires for a user.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
