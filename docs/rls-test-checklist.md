# RLS test checklist

Proves that one user can never read or change another user's data. Run it:

- right after the first `db push` (M2),
- after **every** schema, policy or grant change,
- before launch (M12/M13), pointed at the production project too.

## The one-command way

VS Code PowerShell terminal, in `C:\dev\ur-book-be`:

```powershell
npm run test:db
```

It tests the **linked hosted project** (currently `ur-book-be-dev`) in three layers and ends with `RESULT: all database tests passed.` Anything else means a problem; every problem is printed on a `FAIL` line.

| Layer | What runs | What it proves |
|---|---|---|
| 1. SQL | `supabase/tests/rls_isolation.sql`, sent through the Supabase CLI | Policies, grants, constraints, triggers and cascades behave correctly (about 124 checks). It creates fake users and rows inside one function call and rolls everything back, so it leaves nothing behind. |
| 2. API | `supabase/tests/rls_api_test.mjs`, run as two temporary real users | The same isolation holds through the real REST API with real logins: B cannot read, change, delete or forge anything of A's, and anonymous visitors get nothing. |
| 3. Advisor | Supabase's built-in security linter | No ERROR-level findings. Warnings are listed for you to read. |

**No setup and no passwords to manage.** The runner reads the project's keys from your logged-in Supabase CLI, creates two throw-away test users with random passwords, runs Layer 2, then deletes both users. The secret key lives only in memory for the run and is never printed, saved or put in a file.

Exit codes: `0` all passed, `1` a check failed, `2` could not get keys (run `npx supabase login` and `npx supabase link`), `3` the migrations are not on the project yet (run `npx supabase db push`).

To check only that the temporary-user machinery works: `npm run test:db -- --check-auth`.

### Known benign advisor warnings

Supabase's own "automatically enable RLS" trigger function `public.rls_auto_enable()` is flagged as executable by `anon` and `authenticated`. It is a platform-created event-trigger function (it cannot be called through the API) and it enables RLS on new tables, which is what we want. It is not part of our migrations and is left alone.

`public.delete_own_account()` is also listed as executable by `authenticated`. That is intentional: it is the account-deletion function (migration 3). It takes no arguments, deletes only `auth.uid()`, and `anon`/public cannot execute it. The tests below pin all of that down, so any change to its grants or body fails the run.

The advisor also lists "Leaked Password Protection Disabled". That is a Supabase Auth dashboard setting (Auth > Passwords), not part of the schema; Supabase offers it on paid plans, so check the dashboard before launch.

## What the tests check

| Area | Expected result |
|---|---|
| B reads A's profile, user_books, reading_logs, quotes, book_bookmarks, tags, tag links, manual books | 0 rows |
| B updates or deletes any of A's rows | 0 rows affected |
| B inserts a row owned by A, or a child row pointing at A's `user_book_id` / tag | rejected (RLS or foreign key) |
| B links his own `user_books` row to A's private manual book | rejected |
| B inserts or edits shared Open Library books | rejected / 0 rows |
| B inserts a manual book owned by A | rejected |
| Users insert or delete profiles, change profile `id`, write genres, update tag links | permission denied |
| Anonymous visitor reads or writes any table | permission denied |
| Invalid data (rating 6, finished before started, blank title, bad timezone, case-duplicate tag, duplicate Open Library keys, ...) | rejected by constraints |
| Signup with an 80-character name and a bogus timezone | profile still created (name cut to 50, timezone UTC) |
| `updated_at` | set by the trigger, client value ignored |
| Deleting a user | zero rows left for that user; shared Open Library books and other users untouched |
| `delete_own_account()`: anonymous caller, or a token with no user id | refused; nobody deleted |
| `delete_own_account()`: grants and definition | SECURITY DEFINER, empty `search_path`, no arguments, executable by `authenticated` only (not `anon`, not PUBLIC) |
| `delete_own_account()` through the API: B passes `{"user_id": A}` | rejected (the function accepts no user id) |
| `delete_own_account()`: a signed-in user calls it | their account and every row they own are gone; shared Open Library books and other users untouched; they can no longer log in |
| Every public table | RLS on; `anon` holds no privileges |

## Manual fallbacks (only if the runner can't be used)

**Layer 1 by hand:** Supabase dashboard, your dev project, **SQL Editor**, **New query**, paste all of `supabase/tests/rls_isolation.sql`, **Run**. The first result row is `SUMMARY` and must say `passed = true`.

**Layer 2 by hand:** create two users in **Authentication**, **Users**, **Add user** (tick "Auto Confirm User"), put `TEST_USER_A_EMAIL`, `TEST_USER_A_PASSWORD`, `TEST_USER_B_EMAIL`, `TEST_USER_B_PASSWORD` plus `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (never commit it), then run:

```powershell
node --env-file=.env.local supabase/tests/rls_api_test.mjs
```

**Dashboard spot check:** **Table Editor** should show RLS enabled on every table. Migration 2 also fails by itself if any table lacks RLS or if `anon` holds a privilege.

## Testing without the hosted project

There is no Docker on this machine, so there is no local Supabase stack. While writing the migrations, the SQL test was also run against PGlite (Postgres in WebAssembly) with stand-in `auth` objects, and mutation-tested: deliberately weakening a policy, a grant or an index made the matching checks fail. That harness lives outside the project; the hosted run above is the real check.

## Lithium import (migration 5)

`book_bookmarks` and the new `quotes`/`user_books` columns follow the same own-row policies. `import_lithium_book(jsonb)` is SECURITY INVOKER, executable by `authenticated` only. Checked end to end with throwaway users: user B calling it with A's book data creates nothing for A, a second import of the same files adds 0 rows, and a merge never changes the reader's status, rating, review or dates.
