-- Migration 3: account deletion (BLUEPRINT sections 5.5 and 9 rule 9, milestone M12)
--
-- A signed-in user may delete THEIR OWN account. Deleting the row in auth.users
-- removes everything else through the existing ON DELETE CASCADE chain:
--   auth.users -> profiles -> user_books, reading_logs, quotes, tags,
--   user_book_tags, and the user's private (manual) books.
-- Shared Open Library books stay: they hold no personal data.
--
-- Why a function instead of the admin (secret-key) client: users have no
-- permission on auth.users, and CLAUDE.md limits the admin client to inserting
-- shared Open Library books. This SECURITY DEFINER function takes NO arguments
-- and only ever deletes auth.uid(), so it cannot be pointed at anyone else.

create function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'You must be signed in to delete your account.' using errcode = '28000';
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

-- Only signed-in users may call it (never anonymous visitors).
revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- Self-check: fail the migration if the privileges are not what we intend.
do $$
begin
  if has_function_privilege('anon', 'public.delete_own_account()', 'execute') then
    raise exception 'anon must not be able to execute delete_own_account()';
  end if;
  if not has_function_privilege('authenticated', 'public.delete_own_account()', 'execute') then
    raise exception 'authenticated must be able to execute delete_own_account()';
  end if;
  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.delete_own_account()'::regprocedure
      and p.prosecdef
      and p.proconfig @> array['search_path=""']
  ) then
    raise exception 'delete_own_account() must be SECURITY DEFINER with an empty search_path';
  end if;
end;
$$;
