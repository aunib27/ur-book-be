# Ur Book Be: Reading Data Import Plan (Lithium first)

Status: plan only. Nothing is built. The Blueprint lists this as M14 (and CSV as M15), after public launch. Section 12 (bookmarks, duplicates, partial failure) must be accepted before M14 starts. Section 14 lists corrections found by checking this plan against the real schema; where it differs from sections 4 to 12, **section 14 wins**.

## 1. Goal

A user opens Import on their **phone**, picks files from the phone's storage, reviews a table, taps **Import all**. No epubs, no PC, no manual typing of 34 books.

## 2. What the Lithium files really contain (verified on a real backup, app 0.26.0.1)

| File | How the user makes it | Contains | Does NOT contain |
|---|---|---|---|
| **Export zip** | Lithium: Library > select all > Export data | One HTML per book, named by **title**. Highlights (text, colour, chapter), bookmarks | author, ISBN, progress, dates, any ID |
| **`.libak` backup** | Lithium: Settings > Backups > Create new backup | Per book: MD5 hash of the epub, progress (0 to 1), added date, last-opened date, highlights, bookmarks | **title, author, ISBN, cover, finished flag, page count** |

Consequences:
1. The `.libak` alone can never create a readable library (no titles).
2. The export zip alone gives titles and highlights but no reading progress or dates.
3. The two files have no shared ID. The only link found is **highlight text** (same text in both). Test on real data: **13 of 34 books** link this way. The other 21 have no highlights or bookmarks, so nothing connects them.
4. The earlier "hash + ISBN + Open Library" idea only works with the epub files. We are not asking users for epubs, so it is out of the main flow.

## 3. User experience

**Screen 1: Choose files**
- Heading: "Bring your Lithium library"
- Short how-to with 2 collapsible steps (how to make the export zip; how to make the backup).
- Slot 1 (required): Export zip. Slot 2 (optional): `.libak`, labelled "adds reading progress and dates for books with highlights".
- Uses the normal file picker (works on Android directly; no folder scanning).

**Screen 2: Reading files** (progress bar, runs in browser, cancel button)

**Screen 3: Review table** (one row per book)
- Cover + title + author (from Open Library match), edition picker if several matches.
- Match state badge: Matched / Pick one / Not found (add manually).
- Status dropdown (`want_to_read`, `currently_reading`, `read`, `dnf`). Prefilled only when the `.libak` strongly linked it; otherwise `want_to_read`.
- "Last opened" (info only) and "Finished on" (empty date picker, user-filled).
- Counts: highlights, bookmarks.
- Checkbox per row (default on), "Select all / none".

**Screen 4: Import all** then summary: N books added, N highlights, N skipped as duplicates, N need attention.

## 4. Pipeline (all in the browser except the last step)

1. **Read zip(s)** with JSZip. Never upload raw files.
2. **Parse export HTML** (DOMParser, not regex): title from `<h1>`, highlights, chapter titles, bookmarks. Title is also the filename; if they disagree, trust `<h1>`.
3. **Parse `.libak`** (optional): unzip entry `data`, read protobuf with a small hand-written wire reader (about 80 lines; fields below). Check `versionCode`. Unknown version: show "this backup version isn't supported yet", continue with export only.
4. **Link** libak book to export title by normalized highlight text (lowercase, strip non-letters). Checked on the real data: many highlights are tiny (a single word, 2 to 9 characters), so one short shared highlight is weak evidence. Rule: **strong link** = at least 2 shared highlights, or 1 shared highlight of 25+ characters. **Weak link** (1 short shared highlight) = shown as "suggested, please confirm", never applied silently. Several candidates or none = no link, no guess. On the owner's data: 13 books link (about 9 strong, about 4 weak).
5. **Match to Open Library** (title search through our own server route, rate limited, cached): top results shown for the user to confirm. Clean subtitles first (e.g. "The Fury of the Gods: Book Three of the Bloodsworn" searches as "The Fury of the Gods"). Non-English titles (e.g. Bangla) may not match: show "Not found" and offer manual add.
6. **Status guess** only for strong links (weak links need user confirmation): 100% = `read`, 1 to 99% = `currently_reading`, 0% = `want_to_read`. `finished_at` stays empty; the user fills it. The user may edit every field.
7. **Send** the final structured JSON (no raw files) to a server action: Zod validation, auth check, size cap, then insert.

Protobuf fields used (inferred, field names from the community `lithium-backup-merger` project):
- Root: f1 versionCode, f3 repeated Book.
- Book: f1 hash, f2 JSON `{"position": 0..1, "url": ...}`, f4 addedDate (ms), f5 lastOpenDate (ms), f7 repeated Annotation, f8 bookmarks.
- Annotation: f4 highlighted text, section title, colour, dates, note.

## 5. Data mapping (to the blueprint schema)

| Source | Goes to |
|---|---|
| Title/author/cover/edition (Open Library) | `books` (shared OL row, or private manual row if not found) |
| Status (user-confirmed) | `user_books.status` |
| progress, if linked | `user_books.progress_percent` (new column, see section 12.4). **No `reading_logs` rows**: logs need real page numbers and Lithium only gives a fraction. |
| finished date | **Not prefilled.** The review table shows "Last opened" as a separate, read-only info column, and "Finished on" as an empty date picker the user fills or leaves empty. A `read` book without `finished_at` is imported, but is not counted in "books read in year X" until the user adds a date; it shows a small "Add finish date" hint. |
| highlight text, chapter, note | `quotes` (+ new `section_title`, `source`, `external_id`; page unknown) |
| bookmarks | new `book_bookmarks` table (section 12.1) |
| nothing found | left empty. **Never invent data.** |

New columns on `user_books`: `external_source text`, `external_id text`, with `unique (user_id, external_source, external_id)`. For Lithium, `external_id` = normalized title (export zip), or the epub hash when known. This makes re-import safe.

## 6. Duplicate and safety rules
- Duplicates, merge rules and failure handling: see section 12 (this replaces the short notes that were here).
- Limits: file size cap (about 25 MB for the zip, 50 MB for `.libak`), max 2000 books per import, max 20,000 highlights.
- All text is escaped on render; HTML from the export is parsed as text only, never injected.
- Import runs per user through RLS; no secret key in this path.
- Raw files never leave the device. Say so in the UI.

## 7. Build order (inside milestone M14, one Claude Code session each)

1. **M14.1 Parsers (no UI):** `src/lib/import/lithium/{exportZip.ts, libak.ts, link.ts}` with unit tests using small fixtures (a few hand-made HTML files; a tiny synthetic `.libak`, not the user's real file).
2. **M14.2 Matching:** server route for Open Library title search, clean-title helper, confidence rules, tests.
3. **M14.3 Review UI:** table, status dropdowns, edition picker, states (loading, error, empty).
4. **M14.4 Commit action:** migration for `external_*`, Zod schema, server action, idempotency tests.
5. **M14.5 Hardening:** Web Worker + progress, size limits, bad-file messages, mobile QA on a real Android phone, privacy note text.

Each step: Plan mode first, approve edits manually, run tests, commit.

## 8. Acceptance tests
- Owner's real export: 34 books listed; 41 highlights end up under the right books.
- With the `.libak`: only the highlight-linked books (13, of which weak links need confirmation) get progress and dates; the other 21 show no progress and no guessed status.
- Re-import the same files: 0 new rows.
- Corrupt zip, empty zip, unsupported version, zip with an unexpected file: clear error, no crash, nothing partially written.
- Works from phone browser (file picker) and desktop.

## 9. Known limits (be honest in the UI)
- Lithium has no page counts and no author in the export, so those come from Open Library and can be wrong for rare editions; the user confirms.
- 21 of 34 of the owner's books have no highlights, so their progress/dates cannot be recovered from these two files. Only an epub (hash match) could do it; we may add an optional "also add epubs" advanced box later, not in v1.
- Lithium's format is third-party and can change. The parser stays isolated so a format change touches one folder.
- Bangla or other non-English titles may not match Open Library.

## 10. Beyond Lithium
Same screens, new parser per source: **Goodreads / StoryGraph CSV** (easy, already has titles, ISBNs, ratings, dates). Build CSV first if you want users sooner, since it is simpler and reliable.

## 11. Gate

**M14 implementation does not start until section 12 (bookmarks, duplicates, partial failure) is accepted.** Section 12 is the design; section 13 lists the decisions it needs.

## 12. Detailed design

### 12.1 Bookmarks storage

Facts from the real export: only **2 bookmarks in 34 books** (both in one book). Each has a chapter title and a label like "Page 269". That "page" is a label Lithium shows, not a page number we can trust against our own `page_count`, so it is stored as **text**.

Options considered:
| Option | Verdict |
|---|---|
| Put bookmarks into `quotes` | No. Mixes two meanings, pollutes quote lists, stats and export. |
| New table `book_bookmarks` | **Recommended.** Cheap, clean, RLS like the others. |
| Skip bookmarks in v1 | Valid fallback: given 2 of 34, value is low. The parser still reads them so nothing is lost. |

Proposed table:
```
book_bookmarks
  id uuid pk
  user_id uuid not null default auth.uid()
  user_book_id uuid not null
  label text not null            -- chapter / bookmark title, length 1..300
  location_label text null       -- e.g. "Page 269", length <= 100, display only
  source text not null default 'manual' check (source in ('manual','lithium'))
  external_id text null          -- hash of normalized (label + location_label), for dedupe
  created_at timestamptz default now()
  FK (user_book_id, user_id) -> user_books(id, user_id) on delete cascade
  unique (user_book_id, external_id) where external_id is not null
  index (user_book_id)
```
RLS: same four "own rows" policies as `quotes`. UI in v1: a read-only list on Book detail ("Bookmarks"), only shown when it has rows. No add/edit UI in v1 (can come later).

Changes to `quotes` (same migration): `section_title text null (<=200)` for the chapter, `source text not null default 'manual'` (`manual` or `lithium`), `external_id text null`, and `unique (user_book_id, external_id) where external_id is not null`. Highlight colour is **not** stored in v1.

### 12.2 Duplicate handling

Four levels, checked in this order. **The server decides; the browser only suggests.**

**Level 1: same book already in the user's library?**
1. Existing `user_books` row with the same `(external_source, external_id)` (a previous Lithium import).
2. The chosen Open Library edition/work key already belongs to one of the user's `user_books`.
3. Same *normalized title + first author* as one of the user's books (normalize: lowercase, remove accents, drop subtitle after ":", drop punctuation and a leading "the"). This one is only a **"possible duplicate"**, never automatic.
4. Otherwise: new book.

**Row action on a duplicate** (the user sees it in the review table; default is Merge):
| Action | What happens |
|---|---|
| **Merge** (default) | Add only highlights/bookmarks not already there. Fill a field **only if it is empty**. Never overwrite the user's own status, rating, review, dates, tags. Progress is updated only if the book has none yet. |
| **Skip** | Nothing is written for that book. |
(There is no "import as separate copy": `unique (user_id, book_id)` forbids it.)

**Level 2: highlights and bookmarks.** `external_id` = SHA-256 of normalized text (+ section title). The server **recomputes** it from the fields and ignores the client's value. Two identical highlights in the same chapter collapse into one: acceptable and stated in the UI.

**Level 3: inside one import.** The browser merges duplicate rows first (two files with the same title: second becomes `title #2` and is flagged). The server re-checks anyway.

**Level 4: the shared `books` table.** Two users may import the same Open Library book at the same moment. Never "check then insert". Use `insert ... on conflict (ol_edition_key) do nothing`, then select the row. Books not found in Open Library become **private manual books** (`created_by = user`), de-duplicated against that user's own manual books by normalized title.

**Security point:** the browser must never send title/author/cover for a *shared* OL book. It sends only the Open Library key; the server fetches the record itself through the same server-only path as M4 "Add from Open Library". Otherwise any user could poison the shared catalogue.

**`external_id` for Lithium** = `lithium:` + normalized title (the export zip has no better ID). Renaming a title in Lithium produces a different key; Level 1 steps 2 and 3 catch that case.

### 12.3 Partial failure

Rule: **each book is atomic, the whole import is not, and every retry is safe.**

- **Atomic unit = one book.** A Postgres function `import_lithium_book(payload jsonb)` (`security invoker`, so RLS still applies) does, in one transaction: resolve/insert the book, upsert `user_books`, insert quotes and bookmarks, set progress. If anything inside fails, that book rolls back completely and leaves **no half-book**.
- **Batching.** The browser sends **chunks of at most 10 books**; the server action loops and calls the function per book. Short requests avoid timeouts.
- **Per-book result**, returned to the UI: `created | merged | skipped | failed(reason, retryable)`. The review table updates row by row; the final summary lists the counts.
- **Retry.** "Retry failed" re-sends only failed rows. It is safe even if a "failed" book had actually succeeded (response lost), because the idempotency keys turn it into `merged` or `skipped` with **zero duplicates**.
- **Bad individual items** (a highlight over 5,000 characters, empty text): that item is skipped and counted ("2 highlights skipped: too long"). The user's text is never silently truncated. The book still imports.
- **Open Library down for one book** (needed to create the shared row): that book fails as `retryable`; others continue.
- **Browser closed / connection lost mid-way:** already-saved books stay. Raw files are not stored, so the user selects the files again and runs the import; the summary shows "N already imported". This is why idempotency matters more than rollback.
- **Whole-import rollback is not in v1.** Possible later with an `import_batch_id` column on `user_books`, `quotes`, `book_bookmarks` to power "Undo last import". Not worth the complexity now; the review table before commit is the safety net.
- **Abuse limits:** auth required, max 2,000 books and 20,000 highlights per import, rate limit (for example 5 imports per hour per user), Zod validation on every field.

### 12.4 Progress and dates (consequences)

- `reading_logs` needs `page` and `pages_read`. Lithium only has a fraction, and `page_count` is often null, so **no reading_logs rows are created by import**, and no page number is estimated.
- New column `user_books.progress_percent smallint null check (0..100)`. UI: show the percent when `page_count` is null or no page has been logged.
- **Estimated pages (display only, decided).** The UI may show "about N pages (estimate)" = `progress_percent` x `page_count` **only when** the book has a `page_count` and the user has not logged a real page. It is computed at display time and **never stored** in `current_page` or `reading_logs`, and never feeds stats, the activity calendar or pages-per-month. Reason: Lithium progress is a position inside the epub, and Open Library page counts are often missing or from another edition. If the user types a real page, that real value replaces the estimate. Without a page count the UI shows only the percentage.
- Only highlight-linked books get a percentage at all (13 of 34 on the owner's data), because the `.libak` has progress for every book but no titles.
- Effect on stats: imported history appears in the library, "read" counts (when Finished-on is confirmed) and the highlights list, but **not** in the daily activity calendar or pages-per-month charts. That is honest, since the data does not exist.
- `finished_at` is **never derived** from last-opened. Last-opened is shown for reference only; the user confirms the real date (decided).
- `started_at`: not imported (we only know "added" and "last opened"). `created_at` is not overwritten.

### 12.5 Migration summary for M14.4
1. `user_books`: add `external_source text`, `external_id text`, `progress_percent smallint`; unique `(user_id, external_source, external_id)` where both not null.
2. `quotes`: add `section_title`, `source`, `external_id` + partial unique index.
3. New `book_bookmarks` table + RLS + index.
4. Function `import_lithium_book(jsonb)`.
All via a Supabase CLI migration, tested on the dev project first, RLS checklist re-run (user A cannot see/write user B's rows through the function).

### 12.6 Extra tests this design needs
- Import twice: 0 new rows, second summary says all "merged/skipped".
- Kill the network after 5 of 34 books: 5 saved, no half-books; rerun finishes the rest.
- Make one book's insert fail (forced error): only that book fails, rest succeed, retry fixes it.
- Two users import the same OL book at the same time: one shared row.
- A merge never changes the user's existing rating/review/status.
- User A calls the function with user B's `user_book_id`: rejected.
- A client that sends fake title/cover for an OL book: ignored, server data wins.

## 13. Decisions (confirmed by the owner, 2026-12-21)
1. Bookmarks: build `book_bookmarks`, v1 = read-only list.
2. Duplicates: Merge by default; the user's own status, rating, review and dates are never overwritten.
3. Progress: save `progress_percent` for reliably matched books only (strong links, or weak links the user confirms). No activity-calendar data and no fake `reading_logs` from import.
4. Finished date: **not** prefilled from last-opened. Last-opened shown separately; the user confirms or edits the real `finished_at`.
5. Files: export zip required, `.libak` optional.
6. Roadmap: Lithium first, CSV later. Lithium import comes **after the MVP and after public launch** (after M13); CSV after that.
7. Estimated pages: display-only, never stored (see 12.4).

Open questions left for M14 kickoff: none blocking. M14.1 may start after M13.

## 14. Corrections after checking the real schema (2026-12-21)

These were found by comparing section 12 with the migrations and code. They override the earlier text.

1. **Shared Open Library books are resolved on the server, not in SQL.** Users have no insert right on shared `books` rows (only on their own manual books). For each Open Library match, the server action calls `getOrCreateSharedBook` (`src/lib/books/shared-book.ts`, secret key, already handles the race on the unique index). The SQL function `import_lithium_book` then receives a `book_id` and only writes `user_books`, `quotes` and `book_bookmarks`. Drop the `insert ... on conflict (ol_edition_key)` idea: the unique indexes are partial (one for edition keys, one for work-only rows), so it would not match. Books not found in Open Library become private manual books through the user's own rights.
2. **Duplicate checks reuse existing code.** Open Library key check: `src/lib/books/library-status.ts` (covers edition keys and work-only rows). Manual title check: `hasDuplicateManualBook` in `src/lib/books/manual.ts`.
3. **Imports bypass `datesForStatus`** (`src/lib/utils/dates.ts`), which would set `finished_at` to today for `read` and `dnf`. Imports write the status and leave `started_at` and `finished_at` empty. Statistics already count an undated `read` book in "Books read" (all time) but not in per-month or per-year numbers, so the UI hint "Add finish date" is accurate.
4. **Progress and estimated pages.** `progress_percent` is a new column on `user_books`. A display-only page estimate uses `effectivePageCount(page_count_override, books.page_count)` from `src/lib/books/page-count.ts`, never the raw `books.page_count`. When the reader types a real page (`updateProgress`), `progress_percent` is cleared so the estimate and the real page never disagree.
5. **Byte-capped chunks.** The browser sends chunks of at most 10 books **and** at most a fixed number of bytes per chunk, so a request stays under Next's default 1 MB server-action body limit. Raising `serverActions.bodySizeLimit` in `next.config.ts` would need the owner's approval first.
6. **Rate limit.** The "5 imports per hour" limit uses the existing in-memory limiter (`src/lib/utils/rate-limit.ts`). It is weak on a serverless host and that is **accepted for v1**; the hard caps (2,000 books, 20,000 highlights per import) are the real protection.
7. **Genre is left empty on import.** Readers can fill genres later with Settings, Genres, which already uses Open Library subjects. This keeps the import fast.
8. **Database hygiene for the M14.4 migration.** `book_bookmarks` follows the project pattern: RLS on, `revoke all` from `anon` and `authenticated`, explicit grants, four own-row policies, composite foreign key with cascade. The function gets `revoke execute ... from public, anon` and `grant execute ... to authenticated`. The new `quotes` columns get `check (source in ('manual','lithium'))`. New columns on `user_books` need no grant change (table-level grants already apply).
9. **Other places to update at M14:** `delete_own_account` and the SQL/API RLS tests (new tables), `docs/rls-test-checklist.md` counts, generated types, the privacy page (raw files never leave the device), and optionally the CSV export. A new dependency (JSZip) needs the owner's approval first. The repository has no Content-Security-Policy today, so a Web Worker needs no header change.
