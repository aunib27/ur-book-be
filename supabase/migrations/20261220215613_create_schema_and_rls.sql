-- Migration 2: all tables, constraints, indexes, triggers, RLS, grants, genre seed
-- (BLUEPRINT §5 and §9). Depends on migration 1 (reading_status, set_updated_at).
--
-- Conventions used below
--   * Every table: RLS enabled right after creation, policies in this file.
--   * Policies are for role `authenticated` only; `anon` gets no policies
--     and no table privileges.
--   * Policies use (select auth.uid()) - the form Supabase recommends for speed.
--   * Grants are explicit: revoke everything, then grant only what is needed.
--   * Child tables carry user_id and use a composite FK (user_book_id, user_id)
--     so a row can never point at another user's book.


-- ---------------------------------------------------------------------------
-- Helper: is this a real IANA timezone name?
-- Used by a CHECK on profiles.timezone and by the signup trigger.
-- ---------------------------------------------------------------------------
create function public.is_valid_timezone(tz text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = tz);
$$;


-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  display_name        text check (char_length(display_name) <= 50),
  timezone            text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  yearly_reading_goal integer check (yearly_reading_goal between 1 and 1000),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.profiles enable row level security;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Users can read their own profile and edit three columns of it.
-- No INSERT (the signup trigger creates it) and no DELETE (account deletion
-- happens through auth.users, M12).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, timezone, yearly_reading_goal) on public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Signup trigger: create the profile from signup metadata.
-- It must never fail (a failure would block signup), so bad metadata is
-- cleaned up instead of rejected: name cut to 50 chars, bad timezone -> UTC.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(btrim(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 50)), '');
  v_tz   text := coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC');
begin
  if not public.is_valid_timezone(v_tz) then
    v_tz := 'UTC';
  end if;

  insert into public.profiles (id, display_name, timezone)
  values (new.id, v_name, v_tz);

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------------
-- genres (fixed list, read-only for users)
-- ---------------------------------------------------------------------------
create table public.genres (
  id   smallint generated always as identity primary key,
  name text not null unique,
  slug text not null unique
);

alter table public.genres enable row level security;

revoke all on public.genres from anon, authenticated;
grant select on public.genres to authenticated;

create policy genres_select_all on public.genres
  for select to authenticated
  using (true);

-- Seeded here (not in seed.sql) because `db push` does not run seed.sql.
insert into public.genres (name, slug) values
  ('Fiction',                  'fiction'),
  ('Fantasy',                  'fantasy'),
  ('Science Fiction',          'science-fiction'),
  ('Mystery',                  'mystery'),
  ('Thriller',                 'thriller'),
  ('Romance',                  'romance'),
  ('Historical Fiction',       'historical-fiction'),
  ('Literary Fiction',         'literary-fiction'),
  ('Horror',                   'horror'),
  ('Young Adult',              'young-adult'),
  ('Children''s',              'childrens'),
  ('Biography',                'biography'),
  ('Memoir',                   'memoir'),
  ('History',                  'history'),
  ('Science',                  'science'),
  ('Self-Help',                'self-help'),
  ('Philosophy',               'philosophy'),
  ('Poetry',                   'poetry'),
  ('Business',                 'business'),
  ('Religion & Spirituality',  'religion-spirituality'),
  ('Other',                    'other')
on conflict (slug) do nothing;


-- ---------------------------------------------------------------------------
-- books: shared Open Library rows (created_by null) + private manual rows
-- ---------------------------------------------------------------------------
create table public.books (
  id               uuid primary key default gen_random_uuid(),
  source           text not null check (source in ('openlibrary', 'manual')),
  ol_work_key      text,
  ol_edition_key   text,
  isbn_13          text check (isbn_13 ~ '^[0-9]{13}$'),
  isbn_10          text check (isbn_10 ~ '^[0-9]{9}[0-9X]$'),
  title            text not null check (char_length(title) between 1 and 500 and btrim(title) <> ''),
  subtitle         text check (char_length(subtitle) <= 500),
  authors          text[] not null default '{}' check (cardinality(authors) <= 50),
  cover_url        text check (char_length(cover_url) <= 2000 and cover_url ~ '^https?://'),
  page_count       integer check (page_count > 0),
  publication_year smallint check (publication_year between 0 and 2100),
  description      text check (char_length(description) <= 20000),
  created_by       uuid references public.profiles (id) on delete cascade,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint books_manual_has_owner
    check (source <> 'manual' or created_by is not null),
  constraint books_openlibrary_shape
    check (source <> 'openlibrary'
           or (created_by is null and (ol_edition_key is not null or ol_work_key is not null)))
);

-- Uniqueness applies to shared Open Library rows ONLY. If it covered manual
-- rows too, a user could claim an Open Library key in a private row and block
-- (or hijack) the real shared book. Server lookups must also filter on
-- source = 'openlibrary'.
create unique index books_ol_edition_key_uniq
  on public.books (ol_edition_key)
  where source = 'openlibrary' and ol_edition_key is not null;

create unique index books_ol_work_key_uniq
  on public.books (ol_work_key)
  where source = 'openlibrary' and ol_edition_key is null and ol_work_key is not null;

create unique index books_isbn_13_uniq
  on public.books (isbn_13)
  where source = 'openlibrary' and isbn_13 is not null;

create index books_created_by_idx on public.books (created_by);

alter table public.books enable row level security;

create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

revoke all on public.books from anon, authenticated;
grant select, insert, update, delete on public.books to authenticated;

-- Shared Open Library rows are inserted by the server with the secret key
-- (which bypasses RLS), so users only ever write their own manual rows.
create policy books_select on public.books
  for select to authenticated
  using (created_by is null or created_by = (select auth.uid()));

create policy books_insert_manual on public.books
  for insert to authenticated
  with check (source = 'manual' and created_by = (select auth.uid()));

create policy books_update_own_manual on public.books
  for update to authenticated
  using (source = 'manual' and created_by = (select auth.uid()))
  with check (source = 'manual' and created_by = (select auth.uid()));

create policy books_delete_own_manual on public.books
  for delete to authenticated
  using (source = 'manual' and created_by = (select auth.uid()));


-- ---------------------------------------------------------------------------
-- user_books: a user's relationship with a book, plus the journal fields
-- ---------------------------------------------------------------------------
create table public.user_books (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- NO ACTION (not RESTRICT) on purpose: during account deletion the cascade
  -- removes user_books and their manual books in one statement, and NO ACTION
  -- is checked at the end of the statement.
  book_id      uuid not null references public.books (id),
  status       public.reading_status not null default 'want_to_read',
  current_page integer not null default 0 check (current_page >= 0),
  started_at   date,
  finished_at  date,
  rating       smallint check (rating between 1 and 5),
  review       text check (char_length(review) <= 20000),
  reaction     text check (char_length(reaction) <= 200),
  genre_id     smallint references public.genres (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint user_books_dates check (finished_at >= started_at),
  constraint user_books_user_book_uniq unique (user_id, book_id),
  constraint user_books_id_user_uniq unique (id, user_id)
);

create index user_books_user_status_idx   on public.user_books (user_id, status);
create index user_books_user_finished_idx on public.user_books (user_id, finished_at);
create index user_books_book_id_idx       on public.user_books (book_id);
create index user_books_genre_id_idx      on public.user_books (genre_id);

alter table public.user_books enable row level security;

create trigger user_books_set_updated_at
  before update on public.user_books
  for each row execute function public.set_updated_at();

revoke all on public.user_books from anon, authenticated;
grant select, insert, update, delete on public.user_books to authenticated;

create policy user_books_select_own on public.user_books
  for select to authenticated
  using (user_id = (select auth.uid()));

-- The EXISTS runs under the caller's own RLS on books, so it is only true for
-- shared rows or the caller's own manual rows. Without it, a forged book_id
-- could link to someone else's private book (foreign-key checks ignore RLS).
create policy user_books_insert_own on public.user_books
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.books b where b.id = user_books.book_id)
  );

create policy user_books_update_own on public.user_books
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.books b where b.id = user_books.book_id)
  );

create policy user_books_delete_own on public.user_books
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------------
-- reading_logs: progress history (calendar and monthly stats)
-- ---------------------------------------------------------------------------
create table public.reading_logs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  user_book_id uuid not null,
  page         integer not null check (page >= 0),
  pages_read   integer not null check (pages_read >= 0),
  logged_on    date not null,
  created_at   timestamptz not null default now(),

  constraint reading_logs_user_book_fk
    foreign key (user_book_id, user_id)
    references public.user_books (id, user_id) on delete cascade
);

create index reading_logs_user_logged_idx on public.reading_logs (user_id, logged_on);
create index reading_logs_user_book_idx   on public.reading_logs (user_book_id);

alter table public.reading_logs enable row level security;

revoke all on public.reading_logs from anon, authenticated;
grant select, insert, update, delete on public.reading_logs to authenticated;

create policy reading_logs_select_own on public.reading_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy reading_logs_insert_own on public.reading_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy reading_logs_update_own on public.reading_logs
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reading_logs_delete_own on public.reading_logs
  for delete to authenticated using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------------
-- quotes
-- ---------------------------------------------------------------------------
create table public.quotes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  user_book_id uuid not null,
  quote_text   text not null check (char_length(quote_text) between 1 and 5000),
  page_number  integer check (page_number > 0),
  note         text check (char_length(note) <= 5000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint quotes_user_book_fk
    foreign key (user_book_id, user_id)
    references public.user_books (id, user_id) on delete cascade
);

create index quotes_user_book_idx on public.quotes (user_book_id);

alter table public.quotes enable row level security;

create trigger quotes_set_updated_at
  before update on public.quotes
  for each row execute function public.set_updated_at();

revoke all on public.quotes from anon, authenticated;
grant select, insert, update, delete on public.quotes to authenticated;

create policy quotes_select_own on public.quotes
  for select to authenticated using (user_id = (select auth.uid()));
create policy quotes_insert_own on public.quotes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy quotes_update_own on public.quotes
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy quotes_delete_own on public.quotes
  for delete to authenticated using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------------
-- tags (personal) and user_book_tags (links)
-- ---------------------------------------------------------------------------
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40 and btrim(name) <> ''),
  created_at timestamptz not null default now(),

  constraint tags_id_user_uniq unique (id, user_id)
);

-- A user cannot have two tags that differ only by letter case.
create unique index tags_user_lower_name_uniq on public.tags (user_id, lower(name));

alter table public.tags enable row level security;

revoke all on public.tags from anon, authenticated;
grant select, insert, update, delete on public.tags to authenticated;

create policy tags_select_own on public.tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy tags_insert_own on public.tags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy tags_update_own on public.tags
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tags_delete_own on public.tags
  for delete to authenticated using (user_id = (select auth.uid()));

create table public.user_book_tags (
  user_book_id uuid not null,
  tag_id       uuid not null,
  user_id      uuid not null default auth.uid(),

  primary key (user_book_id, tag_id),
  constraint user_book_tags_user_book_fk
    foreign key (user_book_id, user_id)
    references public.user_books (id, user_id) on delete cascade,
  constraint user_book_tags_tag_fk
    foreign key (tag_id, user_id)
    references public.tags (id, user_id) on delete cascade
);

create index user_book_tags_tag_idx on public.user_book_tags (tag_id);

alter table public.user_book_tags enable row level security;

-- Links are added and removed, never edited (no UPDATE grant or policy).
revoke all on public.user_book_tags from anon, authenticated;
grant select, insert, delete on public.user_book_tags to authenticated;

create policy user_book_tags_select_own on public.user_book_tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_book_tags_insert_own on public.user_book_tags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_book_tags_delete_own on public.user_book_tags
  for delete to authenticated using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------------
-- Safety net: fail this migration if any public table lacks RLS, or if
-- `anon` ended up with any table privilege. Changes no data.
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select c.oid, c.relname, c.relrowsecurity
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  loop
    if not r.relrowsecurity then
      raise exception 'RLS is not enabled on public.%', r.relname;
    end if;
    if has_table_privilege('anon', r.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') then
      raise exception 'role anon still has privileges on public.%', r.relname;
    end if;
  end loop;
end;
$$;
