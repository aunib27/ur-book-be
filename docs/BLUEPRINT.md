# Ur Book Be — Project Blueprint (v1.0)

> Public, multi-user digital reading journal and book-tracking web app.
> Status: **Planning approved draft.** No code has been written yet.
> Owner: solo developer · Assistant: Claude Code (VS Code extension)

---

## 0. Key Decisions at a Glance

| Topic | Decision |
|---|---|
| Frontend | Next.js (App Router) + React + TypeScript + Tailwind CSS |
| Backend | Supabase (Postgres, Auth, RLS). Storage **not used in MVP** |
| Book data | Open Library only. Google Books = future fallback |
| Charts | Recharts |
| Validation | Zod (the one extra library, for validating all form/server input) |
| DB migrations | Supabase CLI (SQL migration files kept in Git) |
| Hosting | Vercel |
| Environments | Two Supabase projects: `ur-book-be-dev` and `ur-book-be-prod` |
| Shared vs private | `books` = shared metadata. Everything personal lives in user-owned tables protected by RLS |
| Reviews | Merged into `user_books` (one review per book per user) |
| Genres | One genre per book from a fixed list. Filled in automatically from Open Library subjects when a book is added (best effort); the reader can always change it |
| Progress history | New `reading_logs` table (needed for calendar & monthly stats) |
| Editing a shared book | Creates a **private manual copy**. Shared data is never edited by users |
| Re-reads | Not supported in MVP (one record per user per book) |
| Deploy | First deploy in Milestone 1, not at the end |

---

## 1. Product Vision

**Ur Book Be** is a warm, private space where readers can:

- keep a personal digital library,
- track what they are reading, have read, want to read, or did not finish,
- log reading progress,
- write reviews, one-line reactions, quotes and notes,
- organise books with personal tags,
- browse a visual cover-based bookshelf of finished books,
- see simple, honest reading statistics.

It is a journal + bookshelf + tracker. It is **not** a social network (at least not in v1).

**Target users:** anyone who reads and wants a personal reading record. Multi-user from day one, and every user's data is fully isolated.

---

## 2. Requirements Review: What Changed from the Original Proposal

### 2.1 Contradictions fixed

1. **"Edit book information" vs shared `books` table.** If users could edit shared rows, one user's edit would change the book for everyone (vandalism + privacy leak).
   **Fix:** Open Library books are read-only for users. "Edit" on such a book creates a private manual copy owned by that user, and their `user_books` row is re-pointed to it.
2. **"Completed books" on Bookshelf.** Bookshelf shows only status = `read`. DNF books are not shown on the shelf but appear in the Library.
3. **Reading dates for DNF.** `finished_at` means "date I stopped reading" and is used for both `read` and `dnf`.
4. **Activity calendar with no data source.** Storing only `current_page` cannot produce a calendar or "pages read per month". **Fix:** add `reading_logs`.

### 2.2 Missing requirements added

- **Account deletion** (removes all of the user's data). Required for a public app.
- **Privacy Policy & Terms pages** (simple static pages).
- **Custom SMTP** for auth emails before public launch (Supabase's built-in email has very low sending limits and is meant for testing only).
- **User timezone** stored in profile so "books read this month" is correct for each user.
- **Re-read policy** stated: not supported in MVP.
- **Rate limiting / abuse protection** on the book-search endpoint (basic, in First Public Release).
- **RLS test procedure** (two test users trying to read each other's data).

### 2.3 Scope adjustments

The original MVP was large for a solo starter. Work is re-ordered so there is a usable app early and every milestone ends with something that works (see §3 and §11).

---

## 3. Final Feature List

### 3.1 Essential MVP (private beta: you + a few friends)

**Accounts**
- Email/password signup, email verification, login, logout, password reset, persistent sessions
- Profile auto-created on signup (display name, timezone)

**Books & Library**
- Search Open Library by title, author or ISBN
- Add a search result to my library with a status
- Add a book manually (only title required)
- Edit a book (manual books directly; Open Library books via private copy)
- Cover with fallback placeholder
- 4 statuses: Read · Currently Reading · Want to Read · DNF
- Library page: cover grid, search my library, filter by status, sort (recently added, title, author, date finished)
- Book detail page

**Journal (on the book detail page)**
- 1–5 star rating
- Long review + one-line reaction
- Date started / date finished
- Progress update (current page), which writes a reading log

**Dashboard (simple)**
- Currently reading with progress bar + quick "update page"
- Books read this year

### 3.2 First Public Release (before opening signups to everyone)

- Quotes & notes (with page number)
- Personal tags
- Genre (user-chosen)
- Bookshelf page (cover grid of read books; filter by year, genre, rating)
- Statistics page: total books, books per month, books per year, total pages, top genres, longest book, annual goal progress, monthly activity calendar
- Annual reading goal (profile setting + dashboard widget)
- Recently finished on dashboard
- CSV export
- Account deletion
- Privacy Policy & Terms
- Custom SMTP, production Supabase project, production Vercel deploy
- Responsive polish, empty/loading/error states, accessibility pass
- Basic rate limiting on `/api/books/search`

### 3.3 Future Enhancements (not before the app is stable)

- Dark mode, extra themes, PWA
- Custom cover upload (Supabase Storage)
- Re-reads (multiple reading sessions per book)
- Google Books fallback
- Goodreads / StoryGraph CSV import
- Barcode scanning
- External reading-progress sync + "Sync Now" button (see §10.7)
- Optional social features (public profiles, sharing). Requires a full privacy redesign first.

**Explicitly excluded:** social feeds, followers, AI recommendations, purchasing/price tracking, series management, gamification.

---

## 4. Technology Stack: Final Assessment

| Technology | Verdict | Notes |
|---|---|---|
| Next.js App Router + TS | ✅ Keep | Server Components for reading data, Server Actions for writes |
| Tailwind CSS | ✅ Keep | Design tokens defined once (colours, fonts) |
| Supabase Auth + Postgres + RLS | ✅ Keep | Use the `@supabase/ssr` package for cookie-based sessions in Next.js |
| Supabase Storage | ⏸ Defer | Only needed for custom cover uploads (future) |
| Open Library | ✅ Keep | Called from our server, never directly from the browser |
| Recharts | ✅ Keep | Only on the statistics page (client component) |
| Zod | ➕ Add | Validate every Server Action / API input. Small, standard, clear reason |
| Supabase CLI | ➕ Add (dev tool) | Schema lives in versioned SQL migration files; generates TypeScript types |
| `next/font` | ✅ Built-in | Serif headings + sans body, no external CSS |
| Vercel | ✅ Keep | Free tier is enough for launch |
| UI component library | ❌ Not now | Build ~10 small components ourselves. Revisit only if it becomes painful |
| State library (Redux/Zustand) | ❌ Not needed | Server Components + URL search params cover it |
| ORM (Prisma/Drizzle) | ❌ Not needed | Supabase client + generated types is enough and keeps RLS simple |

**Packages (complete list for MVP):** `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `recharts` (added at the statistics milestone), `supabase` (dev dependency, the CLI).

---

## 5. Database Design (Final)

### 5.1 Entity overview

```
auth.users (Supabase)
   │ 1:1
profiles ──────────────┐
   │ 1:N               │ 1:N
user_books ── N:1 ── books (shared OL rows + private manual rows)
   │  │  │
   │  │  └── 1:N reading_logs
   │  └───── 1:N quotes
   └──────── N:M tags  (via user_book_tags)
user_books ── N:1 ── genres (fixed list)
```

**Removed from original proposal:** `reviews` (merged into `user_books`), `book_genres` (genre is now a per-user choice on `user_books`).
**Added:** `reading_logs`.
**Renamed:** `user_tags` → `tags`, `book_tags` → `user_book_tags`.

### 5.2 Conventions

- Primary keys: `uuid default gen_random_uuid()` (except `genres`: small integer)
- Timestamps: `timestamptz not null default now()`; `updated_at` maintained by a trigger
- Calendar dates (started/finished/logged): `date`, the user's **local** date chosen in the UI
- All personal tables carry `user_id` so RLS is a simple `user_id = auth.uid()` check
- Child tables use a **composite foreign key** `(user_book_id, user_id) → user_books(id, user_id)` so a row can never point at another user's book even if someone forges an ID

### 5.3 Enum

```sql
create type reading_status as enum ('want_to_read', 'currently_reading', 'read', 'dnf');
```

### 5.4 Tables

#### `profiles`
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK, FK → `auth.users(id)` on delete cascade |
| display_name | text | null, length ≤ 50 |
| timezone | text | not null, default `'UTC'` (set from the browser at signup) |
| yearly_reading_goal | int | null, check 1–1000 |
| created_at / updated_at | timestamptz | |

Created automatically by a trigger on `auth.users` insert.
(`preferences` jsonb from the original proposal is dropped until there is a real preference to store.)

#### `books` (shared + private manual)
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| source | text | not null, check in (`'openlibrary'`, `'manual'`) |
| ol_work_key | text | null, e.g. `/works/OL45883W` |
| ol_edition_key | text | null, e.g. `/books/OL7353617M` |
| isbn_13 | text | null, 13 digits |
| isbn_10 | text | null, 10 chars |
| title | text | not null, length 1–500 |
| subtitle | text | null |
| authors | text[] | not null, default `'{}'` |
| cover_url | text | null |
| page_count | int | null, check > 0 |
| publication_year | smallint | null, check 0–2100 |
| description | text | null |
| created_by | uuid | null, FK → `profiles(id)` on delete cascade |
| created_at / updated_at | timestamptz | |

Constraints:
- `source = 'manual'` ⇒ `created_by is not null`
- `source = 'openlibrary'` ⇒ `created_by is null and (ol_edition_key is not null or ol_work_key is not null)`
- Unique partial index on `ol_edition_key` where not null
- Unique partial index on `isbn_13` where `source = 'openlibrary'`
- Index on `created_by`

#### `user_books` (the user's relationship with a book + journal)
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | not null, default `auth.uid()`, FK → `profiles(id)` on delete cascade |
| book_id | uuid | not null, FK → `books(id)` (no action) |
| status | reading_status | not null, default `'want_to_read'` |
| current_page | int | not null default 0, check ≥ 0 |
| started_at | date | null |
| finished_at | date | null; check `finished_at >= started_at` |
| rating | smallint | null, check 1–5 |
| review | text | null, length ≤ 20,000 |
| reaction | text | null, length ≤ 200 |
| genre_id | smallint | null, FK → `genres(id)` |
| page_count_override | int | null, check 1–99,999 (migration 4): the reader's own page count; when set it wins over `books.page_count` for progress, stats and CSV |
| created_at / updated_at | timestamptz | |

Constraints & indexes:
- `unique (user_id, book_id)`: a user can't add the same book twice
- `unique (id, user_id)`: target for child composite FKs
- Index `(user_id, status)`: library filters, dashboard
- Index `(user_id, finished_at)`: bookshelf & statistics

#### `reading_logs`
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | not null, default `auth.uid()` |
| user_book_id | uuid | not null |
| page | int | not null, check ≥ 0 (page reached) |
| pages_read | int | not null, check ≥ 0 (difference from previous page, never negative) |
| logged_on | date | not null (user's local date) |
| created_at | timestamptz | |

FK `(user_book_id, user_id) → user_books(id, user_id)` on delete cascade. Index `(user_id, logged_on)`.

#### `quotes`
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | not null, default `auth.uid()` |
| user_book_id | uuid | not null |
| quote_text | text | not null, length 1–5,000 |
| page_number | int | null, check > 0 |
| note | text | null, length ≤ 5,000 |
| created_at / updated_at | timestamptz | |

Composite FK → `user_books` on delete cascade. Index `(user_book_id)`.

#### `genres` (fixed, seeded list)
| Column | Type | Rules |
|---|---|---|
| id | smallint | PK, generated identity |
| name | text | not null unique |
| slug | text | not null unique |

Seed ~20 genres (Fiction, Fantasy, Science Fiction, Mystery, Thriller, Romance, Historical Fiction, Literary Fiction, Horror, Young Adult, Children's, Biography, Memoir, History, Science, Self-Help, Philosophy, Poetry, Business, Religion & Spirituality, Other).

#### `tags`
| Column | Type | Rules |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | not null, default `auth.uid()`, FK → profiles on delete cascade |
| name | text | not null, length 1–40 |
| created_at | timestamptz | |

Unique index on `(user_id, lower(name))`. Also `unique (id, user_id)`.

#### `user_book_tags`
| Column | Type | Rules |
|---|---|---|
| user_book_id | uuid | not null |
| tag_id | uuid | not null |
| user_id | uuid | not null, default `auth.uid()` |

PK `(user_book_id, tag_id)`. Composite FKs to `user_books(id, user_id)` and `tags(id, user_id)`, both on delete cascade. Index `(tag_id)`.

### 5.5 Deletion rules

| When this is deleted | What happens |
|---|---|
| Auth user | profile → cascade → user_books, logs, quotes, tags, manual books all removed |
| user_book | its logs, quotes, tag links removed |
| tag | its links removed (books untouched) |
| shared OL book | never deleted by users; FK from user_books uses default **NO ACTION** (not RESTRICT) so cascades during account deletion resolve correctly at end of statement |

### 5.6 Triggers & functions

- `set_updated_at()`: before update on every table with `updated_at`
- `handle_new_user()`: `security definer`, after insert on `auth.users`, inserts the profile (display name + timezone from signup metadata)
- Statistics: start with plain queries; if moved to SQL views, they **must** be created `with (security_invoker = true)`, otherwise views bypass RLS

### 5.7 Row Level Security strategy

RLS **enabled on every table**. Policies use `(select auth.uid())` (Supabase's recommended form for performance). All policies are for the `authenticated` role only; `anon` gets nothing.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | own (`id = uid`) | trigger only | own | via account deletion only |
| books | `created_by is null OR created_by = uid` | manual rows only, `created_by = uid`. OL rows inserted by server (see 6.3) | own manual rows | own manual rows |
| user_books | own | own | own | own |
| reading_logs | own | own | own | own |
| quotes | own | own | own | own |
| genres | all authenticated | none | none | none |
| tags | own | own | own | own |
| user_book_tags | own | own | none | own |

**Why this is safe:** shared OL book rows contain only public catalogue data (title, author, cover). Knowing that a book exists in the table reveals nothing about *who* has it. Every personal fact (status, progress, rating, review, quotes, tags, dates) lives in tables where RLS allows a user to see only rows with their own `user_id`, and the composite FKs prevent cross-user linking.

---

## 6. Book Identification & Duplicate Strategy

### 6.1 Identity rules (in priority order)
1. **Open Library edition key** (`/books/OL…M`), the primary identity for shared rows
2. **ISBN-13** (convert ISBN-10 → ISBN-13 before comparing)
3. If an OL search result has only a work key (no edition), use the work key and its best edition data

### 6.2 Manual books
- Always private (`created_by = user`), never deduplicated globally
- A user can't create two manual books with the same title + first author (soft check in the app, not a DB constraint)

### 6.3 Adding an Open Library book (flow)
1. Browser sends **only the OL key** (and chosen status) to a Server Action
2. Server checks if a `books` row with that key/ISBN already exists → reuse it
3. If not, **the server fetches the data from Open Library itself**, normalises it, and inserts the row using a server-only admin client
4. Server inserts the `user_books` row using the user's own session (RLS applies)

Because the server fetches the metadata, a user can never inject fake data into shared rows. The admin (secret) key is used **only** in this single server-only module.

### 6.4 Editing
- Manual book → update directly
- OL book → "Edit details" copies it into a new manual book owned by the user, and re-points their `user_books.book_id`. Journal data is untouched.

---

## 7. Application Architecture

### 7.1 Folder structure (start from the official scaffold and grow into this)

```
ur-book-be/
├── docs/
│   ├── BLUEPRINT.md            ← this file
│   └── rls-test-checklist.md
├── supabase/
│   ├── migrations/             ← versioned SQL (schema, RLS, triggers, seed)
│   └── seed.sql                ← genres
├── public/
│   └── cover-placeholder.svg
├── src/
│   ├── app/
│   │   ├── (marketing)/        ← landing page, privacy, terms (public)
│   │   │   ├── page.tsx
│   │   │   ├── privacy/page.tsx
│   │   │   └── terms/page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── forgot-password/
│   │   │   ├── reset-password/
│   │   │   └── auth/confirm/route.ts   ← email-link handler
│   │   ├── (app)/              ← protected area, shared layout with nav
│   │   │   ├── layout.tsx
│   │   │   ├── home/
│   │   │   ├── library/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── add/page.tsx
│   │   │   │   └── [userBookId]/page.tsx
│   │   │   ├── bookshelf/
│   │   │   ├── statistics/
│   │   │   └── settings/
│   │   ├── api/
│   │   │   ├── books/search/route.ts   ← Open Library proxy
│   │   │   └── export/route.ts         ← CSV
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/          ← Button, Input, Card, Modal, StarRating, EmptyState…
│   │   ├── layout/      ← Nav, Header, MobileNav
│   │   ├── books/       ← BookCover, BookCard, BookGrid, StatusBadge
│   │   ├── journal/     ← ReviewForm, QuoteList, TagPicker, ProgressForm
│   │   └── stats/       ← charts (client components)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts     ← browser client
│   │   │   ├── server.ts     ← server client (cookies)
│   │   │   ├── admin.ts      ← secret key, `import "server-only"`
│   │   │   └── session.ts    ← session refresh used by middleware/proxy
│   │   ├── openlibrary/      ← search, fetch edition, normalise, cover URLs
│   │   ├── validation/       ← Zod schemas
│   │   ├── stats/            ← pure functions that compute statistics
│   │   └── utils/            ← dates/timezone, isbn helpers, csv
│   └── types/
│       └── database.ts       ← generated by Supabase CLI (never hand-edited)
├── middleware.ts (or proxy.ts in newer Next.js) ← refresh session, protect (app) routes
├── .env.local                ← never committed
├── .env.example              ← committed, no real values
├── CLAUDE.md
└── README.md
```

Server Actions live next to the page that uses them (`library/actions.ts`, `settings/actions.ts`).

### 7.2 Layers & responsibilities

| Layer | Responsibility |
|---|---|
| Pages (Server Components) | Read data with the server Supabase client, render HTML |
| Client Components | Only where interaction is needed (forms, star rating, charts, search box) |
| Server Actions | All writes. Steps: validate with Zod → check user → write → `revalidatePath` |
| Route Handlers (`/api`) | Open Library proxy (caching + User-Agent) and CSV download |
| `lib/` | Plain TypeScript, no React. Easy to test and reuse |
| Middleware / proxy | Refresh auth session, redirect logged-out users away from `(app)` |
| Postgres + RLS | The **real** security boundary. App code is a convenience; RLS is the guarantee |

### 7.3 Environment variables

| Name | Where used | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (older projects: anon key) | browser + server | no (protected by RLS) |
| `SUPABASE_SECRET_KEY` (older projects: service_role key) | `lib/supabase/admin.ts` only | **YES, never `NEXT_PUBLIC_`** |
| `NEXT_PUBLIC_SITE_URL` | auth redirect links | no |
| `OPENLIBRARY_CONTACT_EMAIL` | User-Agent header | no |

---

## 8. Design System

**Mood:** warm, editorial, calm. A reading journal, not an admin panel.

| Token | Value (starting point) |
|---|---|
| Background | cream `#FAF6EE` |
| Surface / cards | `#FFFDF8` |
| Primary (sage) | `#7C9A82` · hover `#66846C` |
| Accent (warm brown) | `#8B5E3C` |
| Text | `#2E2A25` · muted `#6B645B` |
| Border | `#E7DFD1` |
| Heading font | serif (e.g. Fraunces or Lora via `next/font`) |
| Body font | sans (e.g. Inter or Source Sans 3 via `next/font`) |
| Radius | 12px cards, 8px inputs |
| Shadow | very soft, one level only |
| Icons | one icon set, outline style, used sparingly |

**UX rules**
- Max 5 nav items: Home · Library · Bookshelf · Statistics · Settings (bottom nav on mobile)
- "Add book" always reachable in one tap
- Progress update in ≤ 2 taps from dashboard
- Every list has an empty state that tells the user what to do next
- Covers keep 2:3 aspect ratio; missing covers show a typographic placeholder (title + author on a coloured spine)
- Mobile-first; test at 375px, 768px, 1280px
- Contrast meets WCAG AA; all inputs have labels; star rating usable by keyboard

---

## 9. Security & Privacy Rules

1. RLS on every table, no exceptions. A table without RLS = a bug.
2. Secret key only in `lib/supabase/admin.ts` with `import "server-only"`.
3. Always use `supabase.auth.getUser()` (verified) on the server, not `getSession()`, when making security decisions.
4. Validate all input with Zod in Server Actions and route handlers.
5. Never trust IDs from the browser; RLS + composite FKs make forged IDs harmless.
6. `.env.local` in `.gitignore`; `.env.example` committed with empty values.
7. Statistic views (if any) use `security_invoker = true`.
8. Auth email redirect URLs restricted to our domains in Supabase settings.
9. Account deletion removes everything (cascade) and signs the user out.
10. No analytics/trackers in MVP. Privacy Policy explains what is stored.

---

## 10. Technical Risks

Legend: **[Confirmed]** = known limitation · **[Assumption]** = must verify during development.

### 10.1 Open Library API
- **[Confirmed]** Free, no API key, but no uptime guarantee; it can be slow or temporarily down.
- **[Confirmed]** Asks heavy users to send a descriptive User-Agent with contact info and to avoid bulk scraping.
- **[Confirmed]** Data quality varies: missing page counts, multiple editions, inconsistent author names, noisy subjects.
- **[Assumption]** Current rate limits and the exact fields returned by `search.json`: check docs at implementation time.
- **Mitigation:** call only from our server; cache search responses (e.g. 1 hour); request only needed fields; short timeout; always offer "Add manually".

### 10.2 Duplicate metadata
- **[Confirmed]** Same work has many editions/ISBNs; two users may add different editions of the same book. This is acceptable (they are different editions).
- **Mitigation:** dedupe by edition key / ISBN-13 only (§6). Don't attempt fuzzy title matching in MVP.

### 10.3 Cover availability
- **[Confirmed]** Many books have no cover. Open Library's Covers API can return a blank image instead of an error unless asked not to.
- **[Assumption]** Cover-by-ISBN request limits: verify in docs. Prefer cover IDs from search results.
- **Mitigation:** store `cover_url` at add time; `onError` fallback to placeholder; configure `next/image` remote patterns or use plain `<img>` for covers.

### 10.4 Supabase security
- **[Confirmed]** Tables created via SQL have RLS **off** until enabled. Must be enabled in the same migration.
- **[Confirmed]** Views run with owner rights unless `security_invoker` is set.
- **[Confirmed]** Built-in auth email is for testing only (very low limits). Custom SMTP needed for launch.
- **[Confirmed]** Free-tier projects pause after a period of inactivity.
- **[Assumption]** Current free-tier limits (DB size, MAU, egress): check the pricing page before launch.

### 10.5 User data isolation
- **Risk:** a forgotten policy or a leaked secret key.
- **Mitigation:** RLS test checklist (§11, M2) run after every schema change; secret key used in one file only; code review rule in CLAUDE.md.

### 10.6 Reading statistics
- **Risk:** timezone errors (a book finished at 11 pm in Dhaka counted in the wrong month/year in UTC). **Mitigation:** store dates as `date` in user's local calendar; compute "today" using profile timezone.
- **Risk:** books without page count → "total pages" undercounts. **Mitigation:** show "based on N books with page counts".
- **Risk:** progress going backwards (typo). **Mitigation:** `pages_read` never negative.
- **Definition (fixed):** "Books read in year X" = status `read` and `finished_at` in year X. DNF not counted. Pages read = sum of `page_count` of read books (simple, explainable).

### 10.7 Future external reading sync
- **[Confirmed]** Kindle and Apple Books do **not** offer public reading-progress APIs. Unofficial scraping would break terms and is excluded.
- **[Assumption]** Some platforms/devices (e.g. Kobo, KOReader, Readwise, Google Play Books) may offer exports, plugins or APIs: needs dedicated research later.
- **Design for the future (no work now):** progress is already written as `reading_logs` rows. A future integration only needs to add a `source` column to `reading_logs`, an `integrations` table (provider, tokens encrypted, last_synced_at), and a server job that converts external progress into logs. "Sync Now" = a button that triggers that job. No rebuild needed.

---

## 11. Implementation Plan (Milestones)

Each milestone = one or more Git branches, merged only when its test passes.

### M0 — Environment Ready
- **Objective:** tools installed and verified.
- **Tech:** Node.js LTS, Git for Windows, VS Code, Claude Code extension, GitHub, Supabase, Vercel accounts.
- **Result:** `node -v`, `npm -v`, `git --version` work; Claude Code panel signed in.
- **Test:** all three commands print versions.

### M1 — Project Foundation + First Deploy
- **Objective:** empty but real app, live on the internet.
- **Files:** scaffold from `create-next-app`, `CLAUDE.md`, `docs/BLUEPRINT.md`, `.env.example`, basic `layout.tsx`, fonts + colour tokens, placeholder landing page.
- **Tech:** Next.js, Tailwind, Git, GitHub, Vercel.
- **Result:** landing page in cream/sage style, deployed to a `*.vercel.app` URL; every push to `main` redeploys.
- **Test:** `npm run dev` works; `npm run build` passes; Vercel URL loads on phone and laptop.

### M2 — Database Schema + RLS
- **Objective:** all tables, constraints, triggers, policies, genre seed.
- **Files:** `supabase/migrations/*.sql`, `supabase/seed.sql`, `src/types/database.ts`, `docs/rls-test-checklist.md`.
- **Tech:** Supabase CLI, SQL.
- **Result:** dev database matches §5; types generated.
- **Test:** RLS checklist: create two users A and B; as B, try to select/update/delete A's rows in every table → all must return nothing or fail. Inserting a quote pointing at A's `user_book_id` must fail.

### M3 — Authentication
- **Objective:** full auth flow.
- **Files:** `lib/supabase/{client,server,session}.ts`, middleware/proxy, `(auth)/*` pages, `auth/confirm/route.ts`, `(app)/layout.tsx` with nav + logout, settings page (display name, timezone).
- **Tech:** `@supabase/ssr`, Server Actions, Zod.
- **Result:** signup → verification email → login → protected pages → logout; password reset works; profile row exists.
- **Test:** logged-out visit to `/home` redirects to `/login`; refresh keeps you logged in; reset email link works.

### M4 — Open Library Search + Add Book
- **Objective:** find and add books.
- **Files:** `lib/openlibrary/*`, `api/books/search/route.ts`, `library/add/page.tsx`, `library/actions.ts`, `lib/supabase/admin.ts`, `BookCover` with placeholder.
- **Result:** search by title/author/ISBN; add with status; second user adding the same edition reuses the same `books` row.
- **Test:** add "The Hobbit" from two accounts → one shared `books` row, two `user_books` rows; adding twice from one account shows "already in your library".

### M5 — Manual Add + Edit
- **Objective:** books not in Open Library; safe editing.
- **Files:** manual book form, edit form, copy-on-edit action.
- **Result:** manual book with only a title works; editing an OL book creates a private copy.
- **Test:** User A edits a shared book → User B still sees the original.

### M6 — Library Page + Book Detail
- **Objective:** browse and manage the library.
- **Files:** `library/page.tsx`, `BookGrid`, filters/sort via URL search params, `library/[userBookId]/page.tsx`, status changer, remove-from-library.
- **Result:** grid with status filter, search, sort; detail page shows metadata + status.
- **Test:** filters survive page refresh (they're in the URL); empty state shows for a new user.

### M7 — Journal Core + Progress
- **Objective:** rating, review, reaction, dates, progress logs.
- **Files:** `StarRating`, `ReviewForm`, `ProgressForm`, `journal/actions.ts`.
- **Result:** journal saved per book; updating page creates a `reading_logs` row; marking Read sets `finished_at` (editable).
- **Test:** progress 50 → 80 creates a log with `pages_read = 30`; 80 → 70 creates `pages_read = 0`.

### M8 — Dashboard (MVP complete 🎉)
- **Objective:** home page.
- **Files:** `home/page.tsx`, `CurrentlyReadingCard`, quick progress modal.
- **Result:** currently reading + progress + books read this year.
- **Test:** numbers match the library manually counted. **→ Invite 2–3 friends as private beta.**

### M9 — Quotes, Tags, Genre
- **Files:** `QuoteList`, `QuoteForm`, `TagPicker`, genre select, tag filter in library.
- **Test:** tags are per user (B can't see A's tags); deleting a tag removes it from books only.

### M10 — Bookshelf
- **Files:** `bookshelf/page.tsx`, filters (year, genre, rating).
- **Test:** only `read` books appear; clicking opens the journal.

### M11 — Statistics + Goal
- **Files:** `lib/stats/*.ts` (pure functions), `statistics/page.tsx`, chart components, goal setting in settings, goal widget on dashboard, recently finished.
- **Tech:** Recharts (install here).
- **Test:** create a test account with known data (e.g. 3 books in March, 1 in April) and compare every number by hand.

### M12 — Release Hardening (done)
- **Objective:** ready for strangers.
- **Built:** CSV export (`/api/export`, UTF-8, Excel-safe), account deletion (`delete_own_account()` database function, migration 3, Settings page), privacy and terms pages, error/404/empty/loading states, form validation messages with focus on the first error, accessibility pass (Lighthouse 100, axe clean), search rate limiting (30 per minute per user, in memory), RLS checklist re-run (`npm run test:db`, `docs/rls-test-checklist.md`).
- **Test:** Lighthouse accessibility ≥ 90; CSV opens correctly in Excel/Sheets (UTF-8, Bangla text OK); deleted account leaves zero rows.

### M13 — Public Launch (code ready, deployment open)
- **Done in code:** security headers, `robots.txt`, outside-in smoke test (`npm run smoke -- <url>`), release runbook `docs/RELEASE.md`. The repository is private on GitHub.
- **Also built since M11:** automatic genre from Open Library subjects, logo and tab icons, display name "Ur Book Be", Noto Sans Bengali font fallback, the reader's own page count (`page_count_override`, migration 4) and Open Library's median page count as a fallback.
- **Migrations so far:** (1) enum and `updated_at` helper, (2) schema, RLS and genre seed, (3) `delete_own_account()`, (4) `user_books.page_count_override`.
- **Still to do (needs accounts):** first deploy on Vercel against the dev Supabase project, then the production Supabase project, run migrations, configure custom SMTP, auth redirect URLs, production env vars in Vercel, custom domain (optional), final device testing. Steps: `docs/RELEASE.md`.
- **Test:** full signup → add → journal → export flow on production, on phone and desktop.

### M14 — Lithium import (after public launch)
- **Objective:** a reader brings their Lithium library (export zip, optional `.libak` backup) into the app from a phone, with a review step before anything is saved.
- **Scope:** browser-side parsing, Open Library matching, review table, per-book atomic import that merges duplicates, highlights as quotes, read-only bookmarks, progress as a percentage.
- **Design and gate:** `docs/LITHIUM_IMPORT_PLAN.md`. Its section 12 and the corrections listed there must be accepted before M14.1 starts.
- **Test:** re-importing the same files adds 0 rows; corrupt or unsupported files fail with a clear message and write nothing.

### M15 — CSV import (later)
- **Objective:** import a Goodreads or StoryGraph CSV through the same review screen as M14.
- **Design:** `docs/LITHIUM_IMPORT_PLAN.md`, section 10.
- **Test:** re-import adds 0 rows; titles, ISBNs, ratings and dates map correctly.

---

## 12. Recommended `CLAUDE.md`

Keep it short. Claude Code reads it at the start of every session. Detailed specs stay in `docs/BLUEPRINT.md`.

```markdown
# Ur Book Be — Instructions for Claude

## What this is
Private, multi-user reading journal & book tracker. Full spec: docs/BLUEPRINT.md.
Read the relevant BLUEPRINT section before starting any task.

## How to work with me
- I'm a solo developer learning as I build. Explain before you implement.
- Always propose a short plan first and wait for my approval for anything non-trivial.
- Small steps. One feature per task. Tell me which files you will create/change and why.
- Before asking me to run a command: explain it, say which terminal (VS Code PowerShell)
  and which directory.
- Never add a dependency without asking and giving the reason.
- Never overwrite config files (next.config, tsconfig, tailwind/postcss, package.json scripts)
  without explaining the change.
- If something fails, debug step by step. No rewrites without discussion.
- After each feature, tell me how to test it manually.
- Suggest a Git commit message when a step is done (Conventional Commits: feat:, fix:, chore:).

## Stack (do not change)
Next.js App Router + TypeScript (strict) + Tailwind · Supabase (Postgres, Auth, RLS) via
@supabase/ssr · Zod · Recharts (stats only) · Open Library API · Vercel.
No ORM, no state library, no UI kit.

## Architecture rules
- Server Components by default; "use client" only for interactivity.
- All writes go through Server Actions: validate with Zod → getUser() → write → revalidatePath.
- Open Library is called only from the server (src/lib/openlibrary, /api/books/search).
- Supabase clients: lib/supabase/client.ts (browser), server.ts (server),
  admin.ts (secret key, server-only, ONLY for inserting shared Open Library books).
- Types come from src/types/database.ts (generated; never edit by hand).
- Schema changes only via new files in supabase/migrations. Never edit an applied migration.

## Privacy & security (non-negotiable)
- Every table has RLS enabled with policies in the same migration.
- Personal tables have user_id; child tables use composite FK (user_book_id, user_id).
- Never expose SUPABASE_SECRET_KEY or use it in client code. Never prefix secrets with NEXT_PUBLIC_.
- Use supabase.auth.getUser() for auth checks on the server.
- Users never edit shared `books` rows; editing an Open Library book creates a private manual copy.
- Views must use security_invoker = true.

## Domain rules
- Statuses: want_to_read, currently_reading, read, dnf (labels: Want to Read, Currently Reading, Read, DNF).
- Bookshelf = status read only. "Books read in year X" = read + finished_at in X.
- Dates are local calendar dates (date type) using profile.timezone.
- One user_book per user per book (no re-reads yet).

## Design
Warm editorial journal. Cream bg #FAF6EE, sage #7C9A82, brown #8B5E3C, text #2E2A25.
Serif headings, sans body (next/font). Generous whitespace, soft borders, subtle shadows.
Covers 2:3 with typographic placeholder. Mobile-first. Every list has empty/loading/error states.

## Out of scope (don't build unless I ask)
Social features, barcode scan, AI recommendations, purchasing,
series, gamification, external sync, dark mode, PWA, Storage uploads.
Planned for later, still not to be built until I ask: Lithium import (M14) and CSV import, e.g. Goodreads (M15), both after public launch. Design: docs/LITHIUM_IMPORT_PLAN.md.

## Commands
npm run dev · npm run build · npm run lint
npx supabase migration new <name> · npx supabase db push
npx supabase gen types typescript --linked (save to src/types/database.ts as UTF-8)
```

---

## 13. Open Decisions (confirm before M1)

1. **Genre:** user-chosen from fixed list (recommended), OK?
2. **Re-reads:** postponed to future, OK?
3. **Fonts:** Fraunces + Inter, or Lora + Source Sans 3?
4. **Half-star ratings:** no (1–5 whole stars), OK?
5. **Landing page:** simple one-page intro + Login/Signup buttons, OK?
6. **Domain name:** use `*.vercel.app` until launch, OK?
