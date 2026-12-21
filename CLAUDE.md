# Ur Book Be — Instructions for Claude

## What this is
Private, multi-user reading journal & book tracker. Full spec: docs/BLUEPRINT.md.
Read the relevant BLUEPRINT section before starting any task.

## How to work with me
- I'm a solo developer learning as I build. Explain before you implement.
- Always propose a short plan first and wait for my approval for anything non-trivial.
- Small steps. One feature per task. Tell me which files you will create/change and why.
- Before asking me to run a command: explain it, say which terminal (VS Code PowerShell) and which directory.
- Never add a dependency without asking and giving the reason.
- Never overwrite config files (next.config, tsconfig, tailwind/postcss, package.json scripts) without explaining the change.
- If something fails, debug step by step. No rewrites without discussion.
- After each feature, tell me how to test it manually.
- Suggest a Git commit message when a step is done (Conventional Commits: feat:, fix:, chore:).

## Stack (do not change)
Next.js App Router + TypeScript (strict) + Tailwind · Supabase (Postgres, Auth, RLS) via @supabase/ssr · Zod · Recharts (stats only) · Open Library API · Vercel.
No ORM, no state library, no UI kit.

## Architecture rules
- Server Components by default; "use client" only for interactivity.
- All writes go through Server Actions: validate with Zod → getUser() → write → revalidatePath.
- Open Library is called only from the server (src/lib/openlibrary, /api/books/search).
- Supabase clients: lib/supabase/client.ts (browser), server.ts (server), admin.ts (secret key, server-only, ONLY for inserting shared Open Library books).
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
Social features, barcode scan, AI recommendations, purchasing, series, gamification, external sync, dark mode, PWA, Storage uploads.
Planned for later, still not to be built until I ask: Lithium import (M14) and CSV import, e.g. Goodreads (M15), both after public launch. Design: docs/LITHIUM_IMPORT_PLAN.md.

## Commands
npm run dev · npm run build · npm run lint
npx supabase migration new <name> · npx supabase db push
npx supabase gen types typescript --linked (save to src/types/database.ts as UTF-8)