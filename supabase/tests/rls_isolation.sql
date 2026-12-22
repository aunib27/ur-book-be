-- RLS isolation tests (Layer 1: SQL level)
--
-- HOW TO RUN: Supabase Studio -> SQL Editor -> paste this whole file -> Run.
-- Result: a table with one row per check; the first row is a SUMMARY.
-- Every row must have passed = true.
--
-- SAFE TO RUN: all test data is created inside one function call and rolled
-- back before it returns, so nothing is left in your database. It only needs
-- the schema from the migrations (no manual setup). It creates two fake users
-- (A and B) directly in auth.users and then pretends to be each of them by
-- switching to the `authenticated` role with that user's id in the JWT claims,
-- which is exactly what the API does for a logged-in user.
--
-- Re-run after EVERY schema or policy change.

-- ---- small helpers (live only in this session's temp schema) --------------

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $fn$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $fn$;

create function pg_temp.as_anon() returns void language plpgsql as $fn$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end $fn$;

create function pg_temp.as_admin() returns void language plpgsql as $fn$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $fn$;

-- Runs a statement; returns the error message, or NULL if it succeeded.
create function pg_temp.err(q text) returns text language plpgsql as $fn$
begin
  execute q;
  return null;
exception when others then
  return sqlerrm;
end $fn$;

-- Runs a statement; returns how many rows it affected.
create function pg_temp.nrows(q text) returns bigint language plpgsql as $fn$
declare n bigint;
begin
  execute q;
  get diagnostics n = row_count;
  return n;
end $fn$;

-- Runs a "select count(*)" style query; returns the number.
create function pg_temp.cnt(q text) returns bigint language plpgsql as $fn$
declare n bigint;
begin
  execute q into n;
  return n;
end $fn$;

-- Appends one result to the running list.
create function pg_temp.chk(res jsonb, name text, ok boolean, detail text default null)
returns jsonb language sql as $fn$
  select res || jsonb_build_array(
    jsonb_build_object('t', name, 'ok', coalesce(ok, false), 'd', detail));
$fn$;

-- ---- the tests ------------------------------------------------------------

create function pg_temp.run_rls_tests()
returns table (test text, passed boolean, detail text)
language plpgsql as $fn$
declare
  ua constant uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  ub constant uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  res    jsonb := '[]';
  b_ol   uuid;   -- shared Open Library book
  b_a    uuid;   -- A's private manual book
  b_b    uuid;   -- B's private manual book
  ub_a   uuid;   -- A's user_book (shared book)
  ub_a2  uuid;   -- A's user_book (own manual book)
  ub_b   uuid;   -- B's user_book
  tag_a  uuid;
  tag_b  uuid;
  e      text;
  n      bigint;
  r      record;
  tn     text;
begin
  begin  -- everything in here is rolled back by the RAISE at the very end

    ---------------------------------------------------------------- setup
    insert into auth.users (id, email, raw_user_meta_data) values
      (ua, 'a@rls-test.invalid', '{"display_name":"Alice","timezone":"Asia/Dhaka"}'),
      (ub, 'b@rls-test.invalid', jsonb_build_object('display_name', repeat('x', 80),
                                                    'timezone', 'Not/AZone'));

    res := pg_temp.chk(res, 'signup trigger: profile created from metadata',
      (select count(*) from public.profiles
        where id = ua and display_name = 'Alice' and timezone = 'Asia/Dhaka') = 1);
    res := pg_temp.chk(res, 'signup trigger: long name cut to 50, bad timezone -> UTC',
      (select count(*) from public.profiles
        where id = ub and char_length(display_name) = 50 and timezone = 'UTC') = 1);

    insert into public.books (source, ol_edition_key, title, authors)
      values ('openlibrary', '/books/OL1M', 'Shared OL Book', '{Someone}') returning id into b_ol;
    insert into public.books (source, title, created_by)
      values ('manual', 'A private book', ua) returning id into b_a;
    insert into public.books (source, title, created_by)
      values ('manual', 'B private book', ub) returning id into b_b;

    -- A creates a full set of own data through RLS (also proves the happy path).
    perform pg_temp.as_user(ua);
    insert into public.user_books (book_id, status) values (b_ol, 'read') returning id into ub_a;
    insert into public.user_books (book_id) values (b_a) returning id into ub_a2;
    insert into public.reading_logs (user_book_id, page, pages_read, logged_on)
      values (ub_a, 50, 50, current_date);
    insert into public.quotes (user_book_id, quote_text, page_number)
      values (ub_a, 'A quote', 12);
    insert into public.book_bookmarks (user_book_id, label, location_label, source, external_id)
      values (ub_a, 'A bookmark', 'Page 1', 'lithium', 'k1');
    insert into public.tags (name) values ('Fantasy') returning id into tag_a;
    insert into public.user_book_tags (user_book_id, tag_id) values (ub_a, tag_a);

    -- B creates own data.
    perform pg_temp.as_user(ub);
    insert into public.user_books (book_id) values (b_ol) returning id into ub_b;
    insert into public.tags (name) values ('Mine') returning id into tag_b;

    ---------------------------------------------- A: own data is usable
    perform pg_temp.as_user(ua);
    res := pg_temp.chk(res, 'A sees exactly own 2 user_books',
      pg_temp.cnt('select count(*) from public.user_books') = 2);
    res := pg_temp.chk(res, 'A sees shared + own manual book, not B''s',
      pg_temp.cnt(format('select count(*) from public.books where id in (%L,%L,%L)', b_ol, b_a, b_b)) = 2);
    res := pg_temp.chk(res, 'A sees only own profile',
      pg_temp.cnt('select count(*) from public.profiles') = 1);
    res := pg_temp.chk(res, 'A sees all 21 genres',
      pg_temp.cnt('select count(*) from public.genres') = 21);
    res := pg_temp.chk(res, 'A can update own user_book (rating 5)',
      pg_temp.nrows(format('update public.user_books set rating = 5 where id = %L', ub_a)) = 1);
    res := pg_temp.chk(res, 'A can update own profile name',
      pg_temp.nrows(format('update public.profiles set display_name = ''Alice B'' where id = %L', ua)) = 1);
    res := pg_temp.chk(res, 'A can set own page_count_override (migration 4)',
      pg_temp.nrows(format('update public.user_books set page_count_override = 320 where id = %L', ub_a)) = 1);
    e := pg_temp.err(format('update public.user_books set page_count_override = 0 where id = %L', ub_a));
    res := pg_temp.chk(res, 'page_count_override rejects 0', e ~* 'check constraint', e);
    e := pg_temp.err(format('update public.user_books set page_count_override = 100000 where id = %L', ub_a));
    res := pg_temp.chk(res, 'page_count_override rejects 100000', e ~* 'check constraint', e);
    res := pg_temp.chk(res, 'A can clear page_count_override',
      pg_temp.nrows(format('update public.user_books set page_count_override = null where id = %L', ub_a)) = 1);
    perform pg_temp.nrows(format('update public.user_books set page_count_override = 411 where id = %L', ub_a));
    e := pg_temp.err(format('update public.user_books set updated_at = ''2000-01-01'', review = ''x'' where id = %L', ub_a));
    res := pg_temp.chk(res, 'updated_at trigger ignores client-supplied value',
      e is null and pg_temp.cnt(format('select count(*) from public.user_books where id = %L and updated_at > ''2001-01-01''', ub_a)) = 1, e);
    e := pg_temp.err(format('update public.profiles set timezone = ''Bad/Zone'' where id = %L', ua));
    res := pg_temp.chk(res, 'A cannot set an invalid timezone', e ~* 'check constraint', e);
    e := pg_temp.err(format('update public.profiles set timezone = ''Europe/London'' where id = %L', ua));
    res := pg_temp.chk(res, 'A can set a valid timezone', e is null, e);
    e := pg_temp.err(format('insert into public.user_books (book_id) values (%L)', b_ol));
    res := pg_temp.chk(res, 'A cannot add the same book twice', e ~* 'duplicate key', e);
    e := pg_temp.err(format('insert into public.user_books (book_id) values (%L)', b_b));
    res := pg_temp.chk(res, 'A cannot link a user_book to B''s private manual book', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.books (source, title, created_by, ol_edition_key) values (''manual'', ''Claimer'', %L, ''/books/OL1M'')', ua));
    res := pg_temp.chk(res, 'A may create a manual book carrying a shared edition key (no clash)', e is null, e);

    ------------------------------------------------ B attacks A's data
    perform pg_temp.as_user(ub);
    res := pg_temp.chk(res, 'B sees only own profile',
      pg_temp.cnt('select count(*) from public.profiles') = 1);
    res := pg_temp.chk(res, 'B sees 0 of A''s user_books',
      pg_temp.cnt(format('select count(*) from public.user_books where user_id = %L', ua)) = 0);
    foreach tn in array array['reading_logs', 'quotes', 'book_bookmarks', 'tags', 'user_book_tags'] loop
      res := pg_temp.chk(res, format('B sees 0 of A''s %s', tn),
        pg_temp.cnt(format('select count(*) from public.%I where user_id = %L', tn, ua)) = 0);
    end loop;
    res := pg_temp.chk(res, 'B sees the shared OL book but not A''s manual book',
      pg_temp.cnt(format('select count(*) from public.books where id = %L', b_ol)) = 1
      and pg_temp.cnt(format('select count(*) from public.books where id = %L', b_a)) = 0);

    res := pg_temp.chk(res, 'B cannot UPDATE A''s user_book',
      pg_temp.nrows(format('update public.user_books set review = ''hacked'' where id = %L', ub_a)) = 0);
    res := pg_temp.chk(res, 'B cannot change A''s page_count_override',
      pg_temp.nrows(format('update public.user_books set page_count_override = 1 where id = %L', ub_a)) = 0);
    res := pg_temp.chk(res, 'B cannot read A''s page_count_override',
      pg_temp.cnt(format('select count(*) from public.user_books where id = %L and page_count_override is not null', ub_a)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s user_book',
      pg_temp.nrows(format('delete from public.user_books where id = %L', ub_a)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE A''s reading_logs',
      pg_temp.nrows(format('update public.reading_logs set page = 1 where user_id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s reading_logs',
      pg_temp.nrows(format('delete from public.reading_logs where user_id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE A''s quotes',
      pg_temp.nrows(format('update public.quotes set quote_text = ''x'' where user_id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s quotes',
      pg_temp.nrows(format('delete from public.quotes where user_id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE A''s tags',
      pg_temp.nrows(format('update public.tags set name = ''x'' where id = %L', tag_a)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s tags',
      pg_temp.nrows(format('delete from public.tags where id = %L', tag_a)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s tag links',
      pg_temp.nrows(format('delete from public.user_book_tags where user_id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE A''s profile',
      pg_temp.nrows(format('update public.profiles set display_name = ''x'' where id = %L', ua)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE A''s manual book',
      pg_temp.nrows(format('update public.books set title = ''x'' where id = %L', b_a)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE A''s manual book',
      pg_temp.nrows(format('delete from public.books where id = %L', b_a)) = 0);
    res := pg_temp.chk(res, 'B cannot UPDATE a shared Open Library book',
      pg_temp.nrows(format('update public.books set title = ''x'' where id = %L', b_ol)) = 0);
    res := pg_temp.chk(res, 'B cannot DELETE a shared Open Library book',
      pg_temp.nrows(format('delete from public.books where id = %L', b_ol)) = 0);

    -- forged inserts
    e := pg_temp.err(format('insert into public.user_books (user_id, book_id) values (%L, %L)', ua, b_ol));
    res := pg_temp.chk(res, 'B cannot insert a user_book owned by A', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.user_books (book_id) values (%L)', b_a));
    res := pg_temp.chk(res, 'B cannot link a user_book to A''s private manual book', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.reading_logs (user_id, user_book_id, page, pages_read, logged_on) values (%L, %L, 1, 1, current_date)', ub, ub_a));
    res := pg_temp.chk(res, 'B cannot log progress on A''s book (as B): foreign key', e ~* 'foreign key', e);
    e := pg_temp.err(format('insert into public.reading_logs (user_id, user_book_id, page, pages_read, logged_on) values (%L, %L, 1, 1, current_date)', ua, ub_a));
    res := pg_temp.chk(res, 'B cannot log progress on A''s book (as A): RLS', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.quotes (user_id, user_book_id, quote_text) values (%L, %L, ''x'')', ub, ub_a));
    res := pg_temp.chk(res, 'B cannot add a quote to A''s book (as B): foreign key', e ~* 'foreign key', e);
    e := pg_temp.err(format('insert into public.quotes (user_id, user_book_id, quote_text) values (%L, %L, ''x'')', ua, ub_a));
    res := pg_temp.chk(res, 'B cannot add a quote to A''s book (as A): RLS', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.book_bookmarks (user_id, user_book_id, label) values (%L, %L, ''x'')', ub, ub_a));
    res := pg_temp.chk(res, 'B cannot add a bookmark to A''s book (as B): foreign key', e ~* 'foreign key', e);
    e := pg_temp.err(format('insert into public.book_bookmarks (user_id, user_book_id, label) values (%L, %L, ''x'')', ua, ub_a));
    res := pg_temp.chk(res, 'B cannot add a bookmark to A''s book (as A): RLS', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.tags (user_id, name) values (%L, ''x'')', ua));
    res := pg_temp.chk(res, 'B cannot create a tag owned by A', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.user_book_tags (user_book_id, tag_id, user_id) values (%L, %L, %L)', ub_b, tag_a, ub));
    res := pg_temp.chk(res, 'B cannot attach A''s tag to B''s book', e ~* 'foreign key', e);
    e := pg_temp.err(format('insert into public.user_book_tags (user_book_id, tag_id, user_id) values (%L, %L, %L)', ub_a, tag_b, ub));
    res := pg_temp.chk(res, 'B cannot attach B''s tag to A''s book', e ~* 'foreign key', e);
    e := pg_temp.err(format('insert into public.user_book_tags (user_book_id, tag_id, user_id) values (%L, %L, %L)', ub_a, tag_a, ua));
    res := pg_temp.chk(res, 'B cannot attach A''s tag to A''s book (as A)', e ~* 'row-level security', e);
    e := pg_temp.err(format('insert into public.books (source, title, created_by) values (''manual'', ''x'', %L)', ua));
    res := pg_temp.chk(res, 'B cannot create a manual book owned by A', e ~* 'row-level security', e);
    e := pg_temp.err($q$insert into public.books (source, title, ol_edition_key) values ('openlibrary', 'Fake', '/books/OLFAKEM')$q$);
    res := pg_temp.chk(res, 'B cannot insert a shared Open Library book', e ~* 'row-level security', e);

    -- privileges that are not granted at all
    e := pg_temp.err(format('insert into public.profiles (id) values (%L)', gen_random_uuid()));
    res := pg_temp.chk(res, 'B cannot insert a profile', e ~* 'permission denied', e);
    e := pg_temp.err(format('delete from public.profiles where id = %L', ub));
    res := pg_temp.chk(res, 'B cannot delete own profile', e ~* 'permission denied', e);
    e := pg_temp.err(format('update public.profiles set id = %L where id = %L', gen_random_uuid(), ub));
    res := pg_temp.chk(res, 'B cannot change own profile id', e ~* 'permission denied', e);
    e := pg_temp.err($q$insert into public.genres (name, slug) values ('Hack', 'hack')$q$);
    res := pg_temp.chk(res, 'B cannot insert a genre', e ~* 'permission denied', e);
    e := pg_temp.err($q$update public.genres set name = 'x'$q$);
    res := pg_temp.chk(res, 'B cannot update genres', e ~* 'permission denied', e);
    e := pg_temp.err($q$delete from public.genres$q$);
    res := pg_temp.chk(res, 'B cannot delete genres', e ~* 'permission denied', e);
    e := pg_temp.err(format('update public.user_book_tags set user_id = %L', ub));
    res := pg_temp.chk(res, 'tag links cannot be updated', e ~* 'permission denied', e);
    e := pg_temp.err('select public.handle_new_user()');
    res := pg_temp.chk(res, 'B cannot call handle_new_user()', e is not null, e);
    e := pg_temp.err('select public.set_updated_at()');
    res := pg_temp.chk(res, 'B cannot call set_updated_at()', e is not null, e);

    ------------------------------------------------ anonymous (not logged in)
    perform pg_temp.as_anon();
    foreach tn in array array['profiles', 'genres', 'books', 'user_books', 'reading_logs',
                              'quotes', 'book_bookmarks', 'tags', 'user_book_tags'] loop
      e := pg_temp.err(format('select * from public.%I', tn));
      res := pg_temp.chk(res, format('anon cannot read %s', tn), e ~* 'permission denied', e);
      e := pg_temp.err(format('delete from public.%I', tn));
      res := pg_temp.chk(res, format('anon cannot delete from %s', tn), e ~* 'permission denied', e);
    end loop;

    ------------------------------------------- constraints (admin, no RLS)
    perform pg_temp.as_admin();
    insert into public.books (source, ol_work_key, title) values ('openlibrary', '/works/OL1W', 'Work-only');
    insert into public.books (source, ol_edition_key, isbn_13, title)
      values ('openlibrary', '/books/OL2M', '9780000000002', 'Has ISBN');

    for r in select * from (values
      ('books: blank title',            $q$insert into public.books (source, title, created_by) values ('manual', '   ', %1$L)$q$,                                   'check constraint'),
      ('books: manual needs owner',     $q$insert into public.books (source, title) values ('manual', 'x')$q$,                                                     'check constraint'),
      ('books: OL row must have no owner', $q$insert into public.books (source, title, ol_edition_key, created_by) values ('openlibrary', 'x', '/books/OLZ1M', %1$L)$q$, 'check constraint'),
      ('books: OL row needs a key',     $q$insert into public.books (source, title) values ('openlibrary', 'x')$q$,                                                'check constraint'),
      ('books: bad isbn_13',            $q$insert into public.books (source, title, created_by, isbn_13) values ('manual', 'x', %1$L, '123')$q$,                   'check constraint'),
      ('books: bad isbn_10',            $q$insert into public.books (source, title, created_by, isbn_10) values ('manual', 'x', %1$L, 'abc')$q$,                   'check constraint'),
      ('books: 51 authors',             $q$insert into public.books (source, title, created_by, authors) values ('manual', 'x', %1$L, array(select 'a' from generate_series(1, 51)))$q$, 'check constraint'),
      ('books: javascript: cover_url',  $q$insert into public.books (source, title, created_by, cover_url) values ('manual', 'x', %1$L, 'javascript:alert(1)')$q$,  'check constraint'),
      ('books: page_count 0',           $q$insert into public.books (source, title, created_by, page_count) values ('manual', 'x', %1$L, 0)$q$,                    'check constraint'),
      ('books: publication_year 3000',  $q$insert into public.books (source, title, created_by, publication_year) values ('manual', 'x', %1$L, 3000)$q$,           'check constraint'),
      ('books: description > 20000',    $q$insert into public.books (source, title, created_by, description) values ('manual', 'x', %1$L, repeat('d', 20001))$q$,  'check constraint'),
      ('books: duplicate OL edition key', $q$insert into public.books (source, title, ol_edition_key) values ('openlibrary', 'x', '/books/OL1M')$q$,                'duplicate key'),
      ('books: duplicate OL work-only key', $q$insert into public.books (source, title, ol_work_key) values ('openlibrary', 'x', '/works/OL1W')$q$,                'duplicate key'),
      ('books: duplicate OL isbn_13',   $q$insert into public.books (source, title, ol_edition_key, isbn_13) values ('openlibrary', 'x', '/books/OL3M', '9780000000002')$q$, 'duplicate key'),
      ('user_books: rating 6',          $q$insert into public.user_books (user_id, book_id, rating) values (%1$L, %3$L, 6)$q$,                                      'check constraint'),
      ('user_books: reaction 201 chars', $q$insert into public.user_books (user_id, book_id, reaction) values (%1$L, %3$L, repeat('r', 201))$q$,                    'check constraint'),
      ('user_books: finished before started', $q$insert into public.user_books (user_id, book_id, started_at, finished_at) values (%1$L, %3$L, '2025-02-01', '2025-01-01')$q$, 'check constraint'),
      ('user_books: negative page',     $q$insert into public.user_books (user_id, book_id, current_page) values (%1$L, %3$L, -1)$q$,                               'check constraint'),
      ('user_books: unknown genre',     $q$insert into public.user_books (user_id, book_id, genre_id) values (%1$L, %3$L, 9999)$q$,                                 'foreign key'),
      ('user_books: bad status',        $q$insert into public.user_books (user_id, book_id, status) values (%1$L, %3$L, 'abandoned')$q$,                            'invalid input value for enum'),
      ('profiles: goal 0',              $q$update public.profiles set yearly_reading_goal = 0 where id = %1$L$q$,                                                  'check constraint'),
      ('profiles: goal 1001',           $q$update public.profiles set yearly_reading_goal = 1001 where id = %1$L$q$,                                                'check constraint'),
      ('profiles: name 51 chars',       $q$update public.profiles set display_name = repeat('n', 51) where id = %1$L$q$,                                            'check constraint'),
      ('reading_logs: negative page',   $q$insert into public.reading_logs (user_id, user_book_id, page, pages_read, logged_on) values (%1$L, %2$L, -1, 0, current_date)$q$, 'check constraint'),
      ('reading_logs: negative pages_read', $q$insert into public.reading_logs (user_id, user_book_id, page, pages_read, logged_on) values (%1$L, %2$L, 1, -1, current_date)$q$, 'check constraint'),
      ('quotes: empty text',            $q$insert into public.quotes (user_id, user_book_id, quote_text) values (%1$L, %2$L, '')$q$,                               'check constraint'),
      ('quotes: page_number 0',         $q$insert into public.quotes (user_id, user_book_id, quote_text, page_number) values (%1$L, %2$L, 'q', 0)$q$,              'check constraint'),
      ('tags: blank name',              $q$insert into public.tags (user_id, name) values (%1$L, '   ')$q$,                                                         'check constraint'),
      ('tags: 41-char name',            $q$insert into public.tags (user_id, name) values (%1$L, repeat('t', 41))$q$,                                               'check constraint'),
      ('tags: case-insensitive duplicate', $q$insert into public.tags (user_id, name) values (%1$L, 'fANTASY')$q$,                                                  'duplicate key')
    ) as v(name, tmpl, pat) loop
      e := pg_temp.err(format(r.tmpl, ua, ub_a, b_b));
      res := pg_temp.chk(res, 'constraint - ' || r.name, e ~* r.pat, e);
    end loop;

    -- same tag name for a DIFFERENT user is fine
    e := pg_temp.err(format('insert into public.tags (user_id, name) values (%L, ''fantasy'')', ub));
    res := pg_temp.chk(res, 'tags: another user may reuse a tag name', e is null, e);

    ------------------------------------------------ cascades
    perform pg_temp.as_user(ua);
    perform pg_temp.nrows(format('delete from public.tags where id = %L', tag_a));
    res := pg_temp.chk(res, 'deleting a tag removes its links but keeps the book',
      pg_temp.cnt(format('select count(*) from public.user_book_tags where tag_id = %L', tag_a)) = 0
      and pg_temp.cnt(format('select count(*) from public.user_books where id = %L', ub_a)) = 1);

    perform pg_temp.as_admin();
    e := pg_temp.err(format('delete from auth.users where id = %L', ua));   -- account deletion cascade
    res := pg_temp.chk(res, 'account deletion cascade succeeds', e is null, e);
    res := pg_temp.chk(res, 'deleting user A leaves zero rows owned by A',
      (select (select count(*) from public.profiles where id = ua)
            + (select count(*) from public.user_books where user_id = ua)
            + (select count(*) from public.reading_logs where user_id = ua)
            + (select count(*) from public.quotes where user_id = ua)
            + (select count(*) from public.tags where user_id = ua)
            + (select count(*) from public.user_book_tags where user_id = ua)
            + (select count(*) from public.books where created_by = ua)) = 0);
    res := pg_temp.chk(res, 'deleting user A keeps the shared Open Library book',
      (select count(*) from public.books where id = b_ol) = 1);
    res := pg_temp.chk(res, 'deleting user A keeps B''s data',
      (select count(*) from public.user_books where user_id = ub) = 1
      and (select count(*) from public.tags where user_id = ub) >= 1);

    ------------------------------------------------ delete_own_account() (migration 3)
    perform pg_temp.as_anon();
    e := pg_temp.err('select public.delete_own_account()');
    res := pg_temp.chk(res, 'delete_own_account: anonymous cannot call it', e ilike '%permission denied%', e);

    perform pg_temp.as_admin();
    perform set_config('request.jwt.claims', '{"role":"authenticated"}', true);   -- signed in, but no user id
    set local role authenticated;
    e := pg_temp.err('select public.delete_own_account()');
    res := pg_temp.chk(res, 'delete_own_account: refuses a token without a user id', e ilike '%must be signed in%', e);
    perform pg_temp.as_admin();
    res := pg_temp.chk(res, 'delete_own_account: those refused calls deleted nobody',
      (select count(*) from auth.users where id = ub) = 1);

    res := pg_temp.chk(res, 'delete_own_account: SECURITY DEFINER, empty search_path, no arguments',
      exists (select 1 from pg_proc p where p.oid = 'public.delete_own_account()'::regprocedure
              and p.prosecdef and p.proconfig @> array['search_path=""'] and p.pronargs = 0));
    res := pg_temp.chk(res, 'delete_own_account: only authenticated may execute (not anon, not public)',
      has_function_privilege('authenticated', 'public.delete_own_account()', 'execute')
      and not has_function_privilege('anon', 'public.delete_own_account()', 'execute')
      and not exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                      where p.oid = 'public.delete_own_account()'::regprocedure and x.grantee = 0));

    perform pg_temp.as_user(ub);
    e := pg_temp.err('select public.delete_own_account()');
    res := pg_temp.chk(res, 'delete_own_account: a signed-in user can delete their own account', e is null, e);
    perform pg_temp.as_admin();
    res := pg_temp.chk(res, 'delete_own_account: that leaves zero rows owned by B',
      (select (select count(*) from auth.users where id = ub)
            + (select count(*) from public.profiles where id = ub)
            + (select count(*) from public.user_books where user_id = ub)
            + (select count(*) from public.reading_logs where user_id = ub)
            + (select count(*) from public.quotes where user_id = ub)
            + (select count(*) from public.tags where user_id = ub)
            + (select count(*) from public.user_book_tags where user_id = ub)
            + (select count(*) from public.books where created_by = ub)) = 0);
    res := pg_temp.chk(res, 'delete_own_account: the shared Open Library book is still there',
      (select count(*) from public.books where id = b_ol) = 1);

    ------------------------------------------------ structure
    res := pg_temp.chk(res, 'RLS enabled on all 9 public tables',
      (select count(*) from pg_class c join pg_namespace s on s.oid = c.relnamespace
        where s.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity) = 9
      and (select count(*) from pg_class c join pg_namespace s on s.oid = c.relnamespace
        where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) = 0);
    res := pg_temp.chk(res, 'anon has no privileges on any public table',
      (select count(*) from pg_class c join pg_namespace s on s.oid = c.relnamespace
        where s.nspname = 'public' and c.relkind = 'r'
          and has_table_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')) = 0);

    raise exception 'rollback test data' using errcode = 'P0099';
  exception when sqlstate 'P0099' then
    null;   -- expected: undoes every row and role change made above
  end;

  return query
    select 'SUMMARY'::text,
           bool_and((x ->> 'ok')::boolean),
           format('%s of %s checks passed',
                  count(*) filter (where (x ->> 'ok')::boolean), count(*))
    from jsonb_array_elements(res) x;
  return query
    select x ->> 't', (x ->> 'ok')::boolean, x ->> 'd'
    from jsonb_array_elements(res) with ordinality as a(x, i)
    order by i;
end $fn$;

select * from pg_temp.run_rls_tests();
