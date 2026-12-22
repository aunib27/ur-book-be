-- Migration 5: Lithium import (M14, lean v1)
--
-- ADDITIVE ONLY. Nothing is dropped, renamed or changed incompatibly:
--   * user_books: three new nullable columns + one unique constraint
--   * quotes:     three new columns (one NOT NULL with a default) + one unique constraint
--   * book_bookmarks: a new table, RLS on, own-row policies
--   * import_lithium_book(jsonb): SECURITY INVOKER, so every statement runs under
--     the caller's own RLS. It cannot read or write anyone else's rows.
--
-- Shared Open Library books are NOT created here. The server resolves them with
-- the existing getOrCreateSharedBook() and passes a book_id; the user_books
-- insert policy still checks that the book is visible to the caller.

-- ---------------------------------------------------------------------------
-- user_books: where an imported book came from, and imported progress
-- ---------------------------------------------------------------------------
alter table public.user_books
  add column external_source   text
    constraint user_books_external_source_len check (char_length(external_source) between 1 and 50),
  add column external_id       text
    constraint user_books_external_id_len check (char_length(external_id) between 1 and 700),
  add column progress_percent  smallint
    constraint user_books_progress_percent_range check (progress_percent between 0 and 100),
  add constraint user_books_external_pair
    check ((external_source is null) = (external_id is null)),
  -- NULLs are distinct in a unique constraint, so ordinary books (both NULL) never collide.
  add constraint user_books_external_uniq unique (user_id, external_source, external_id);

comment on column public.user_books.external_source is 'Import source, e.g. lithium. NULL for books added by hand.';
comment on column public.user_books.external_id is 'Stable id from the import source; makes re-imports idempotent.';
comment on column public.user_books.progress_percent is 'Imported reading progress 0..100 (no pages known). Cleared when the reader logs a real page.';

-- ---------------------------------------------------------------------------
-- quotes: chapter, origin, idempotency key
-- ---------------------------------------------------------------------------
alter table public.quotes
  add column section_title text
    constraint quotes_section_title_len check (char_length(section_title) <= 200),
  add column source        text not null default 'manual'
    constraint quotes_source_check check (source in ('manual', 'lithium')),
  add column external_id   text
    constraint quotes_external_id_len check (char_length(external_id) between 1 and 128),
  add constraint quotes_external_uniq unique (user_book_id, external_id);

-- ---------------------------------------------------------------------------
-- book_bookmarks (read-only list in v1)
-- ---------------------------------------------------------------------------
create table public.book_bookmarks (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid(),
  user_book_id   uuid not null,
  label          text not null check (char_length(label) between 1 and 300),
  -- A label Lithium shows (e.g. "Page 269"). Display only, not a page number we trust.
  location_label text check (char_length(location_label) <= 100),
  source         text not null default 'manual' check (source in ('manual', 'lithium')),
  external_id    text check (char_length(external_id) between 1 and 128),
  created_at     timestamptz not null default now(),

  constraint book_bookmarks_user_book_fk
    foreign key (user_book_id, user_id)
    references public.user_books (id, user_id) on delete cascade,
  constraint book_bookmarks_external_uniq unique (user_book_id, external_id)
);

create index book_bookmarks_user_book_idx on public.book_bookmarks (user_book_id);

alter table public.book_bookmarks enable row level security;

revoke all on public.book_bookmarks from anon, authenticated;
grant select, insert, update, delete on public.book_bookmarks to authenticated;

create policy book_bookmarks_select_own on public.book_bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
create policy book_bookmarks_insert_own on public.book_bookmarks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy book_bookmarks_update_own on public.book_bookmarks
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy book_bookmarks_delete_own on public.book_bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- import_lithium_book(payload jsonb): one book, one transaction
--
-- payload = {
--   book_id: uuid,                       -- already resolved by the server
--   status: reading_status,
--   external_source: text, external_id: text,
--   progress_percent: int | null,        -- only for reliably matched books
--   quotes:    [{ text, section_title, note, external_id }],
--   bookmarks: [{ label, location_label, external_id }]
-- }
--
-- New book: inserts user_books (status given, dates left empty on purpose).
-- Existing book (same external id, or same book_id): MERGE. The reader's own
-- status, rating, review, reaction, dates, tags and genre are never touched.
-- External ids are filled only if empty; progress only if the book has none and
-- no real page has been logged. Quotes and bookmarks already present (same
-- external_id) are skipped. If anything raises, this book rolls back completely.
-- ---------------------------------------------------------------------------
create function public.import_lithium_book(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_book_id   uuid;
  v_status    public.reading_status;
  v_source    text;
  v_extid     text;
  v_progress  smallint;
  v_ub_id     uuid;
  v_result    text;
  v_item      jsonb;
  v_n         integer;
  v_q_added   integer := 0;
  v_q_exist   integer := 0;
  v_q_bad     integer := 0;
  v_b_added   integer := 0;
  v_b_exist   integer := 0;
  v_b_bad     integer := 0;
begin
  if v_uid is null then
    raise exception 'You must be signed in to import.' using errcode = '28000';
  end if;
  if jsonb_typeof(payload) is distinct from 'object' then
    raise exception 'Invalid import payload.' using errcode = '22023';
  end if;

  v_book_id  := (payload ->> 'book_id')::uuid;
  v_status   := (payload ->> 'status')::public.reading_status;
  v_source   := payload ->> 'external_source';
  v_extid    := payload ->> 'external_id';
  v_progress := (payload ->> 'progress_percent')::smallint;

  if v_book_id is null or v_source is null or v_extid is null then
    raise exception 'Invalid import payload.' using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(payload -> 'quotes'), 0) > 5000
     or coalesce(jsonb_array_length(payload -> 'bookmarks'), 0) > 500 then
    raise exception 'Too many highlights or bookmarks for one book.' using errcode = '22023';
  end if;

  -- Already imported before, or the same book is already in the library?
  select ub.id into v_ub_id
  from public.user_books ub
  where ub.user_id = v_uid
    and ((ub.external_source = v_source and ub.external_id = v_extid) or ub.book_id = v_book_id)
  order by (ub.external_id = v_extid) desc nulls last
  limit 1
  for update;

  if v_ub_id is null then
    insert into public.user_books (user_id, book_id, status, external_source, external_id, progress_percent)
    values (v_uid, v_book_id, v_status, v_source, v_extid, v_progress)
    returning id into v_ub_id;
    v_result := 'created';
  else
    update public.user_books ub
    set external_source  = coalesce(ub.external_source, v_source),
        external_id      = coalesce(ub.external_id, v_extid),
        progress_percent = case
          when ub.progress_percent is null and ub.current_page = 0 then v_progress
          else ub.progress_percent
        end
    where ub.id = v_ub_id and ub.user_id = v_uid;
    v_result := 'merged';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(payload -> 'quotes', '[]'::jsonb)) loop
    if char_length(coalesce(v_item ->> 'text', '')) not between 1 and 5000
       or char_length(coalesce(v_item ->> 'section_title', '')) > 200
       or char_length(coalesce(v_item ->> 'note', '')) > 5000
       or char_length(coalesce(v_item ->> 'external_id', '')) not between 1 and 128 then
      v_q_bad := v_q_bad + 1;
      continue;
    end if;
    insert into public.quotes (user_id, user_book_id, quote_text, section_title, note, source, external_id)
    values (v_uid, v_ub_id, v_item ->> 'text', nullif(v_item ->> 'section_title', ''),
            nullif(v_item ->> 'note', ''), 'lithium', v_item ->> 'external_id')
    on conflict (user_book_id, external_id) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 1 then v_q_added := v_q_added + 1; else v_q_exist := v_q_exist + 1; end if;
  end loop;

  for v_item in select * from jsonb_array_elements(coalesce(payload -> 'bookmarks', '[]'::jsonb)) loop
    if char_length(coalesce(v_item ->> 'label', '')) not between 1 and 300
       or char_length(coalesce(v_item ->> 'location_label', '')) > 100
       or char_length(coalesce(v_item ->> 'external_id', '')) not between 1 and 128 then
      v_b_bad := v_b_bad + 1;
      continue;
    end if;
    insert into public.book_bookmarks (user_id, user_book_id, label, location_label, source, external_id)
    values (v_uid, v_ub_id, v_item ->> 'label', nullif(v_item ->> 'location_label', ''),
            'lithium', v_item ->> 'external_id')
    on conflict (user_book_id, external_id) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 1 then v_b_added := v_b_added + 1; else v_b_exist := v_b_exist + 1; end if;
  end loop;

  return jsonb_build_object(
    'result', v_result,
    'user_book_id', v_ub_id,
    'quotes_added', v_q_added, 'quotes_existing', v_q_exist, 'quotes_invalid', v_q_bad,
    'bookmarks_added', v_b_added, 'bookmarks_existing', v_b_exist, 'bookmarks_invalid', v_b_bad
  );
end;
$$;

revoke execute on function public.import_lithium_book(jsonb) from public, anon;
grant execute on function public.import_lithium_book(jsonb) to authenticated;

-- Self-check: fail the migration if the security setup is not what we intend.
do $$
begin
  if has_function_privilege('anon', 'public.import_lithium_book(jsonb)', 'execute') then
    raise exception 'anon must not be able to execute import_lithium_book()';
  end if;
  if not has_function_privilege('authenticated', 'public.import_lithium_book(jsonb)', 'execute') then
    raise exception 'authenticated must be able to execute import_lithium_book()';
  end if;
  if exists (
    select 1 from pg_proc p
    where p.oid = 'public.import_lithium_book(jsonb)'::regprocedure and p.prosecdef
  ) then
    raise exception 'import_lithium_book() must be SECURITY INVOKER';
  end if;
  if not exists (
    select 1 from pg_class c
    where c.oid = 'public.book_bookmarks'::regclass and c.relrowsecurity
  ) then
    raise exception 'RLS must be enabled on book_bookmarks';
  end if;
end;
$$;
