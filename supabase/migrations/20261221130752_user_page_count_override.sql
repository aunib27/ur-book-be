-- Migration 4: a reader's own page count for a book
--
-- Open Library often has no page count for an edition (or only an estimate from
-- other editions). Shared `books` rows can't be edited by users, so the reader's
-- own value lives on their own `user_books` row. When set, it wins over the
-- book's page_count everywhere (progress bar, statistics, export).
--
-- Existing RLS already covers it: the user_books policies limit every read and
-- write to the owner's rows, and the table-level grants include new columns.

alter table public.user_books
  add column page_count_override integer
    constraint user_books_page_count_override_range check (page_count_override between 1 and 99999);

comment on column public.user_books.page_count_override is
  'The reader''s own page count for this book; overrides books.page_count when not null.';
