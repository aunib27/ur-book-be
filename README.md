# Ur_book_Be

A private, multi-user reading journal and book tracker. Full spec: [docs/BLUEPRINT.md](docs/BLUEPRINT.md).

Stack: Next.js (App Router) + TypeScript + Tailwind, Supabase, Zod, Open Library.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values (Supabase dashboard, **Project Settings**, **API Keys**). Only the URL and the publishable key are needed to run the app. Never commit `.env.local`.
3. Start the dev server: `npm run dev` and open http://localhost:3000

## Commands

- `npm run dev` start the dev server
- `npm run build` production build
- `npm run lint` run ESLint
- `npm run smoke -- <url>` check a running site from the outside (see [docs/RELEASE.md](docs/RELEASE.md))
- `npm run test:db` run the database security tests against the linked Supabase project (see [docs/rls-test-checklist.md](docs/rls-test-checklist.md))

## Authentication

Email and password accounts with email confirmation, built on Supabase Auth and `@supabase/ssr` (session in cookies).

| Route | What it is |
|---|---|
| `/signup`, `/login`, `/forgot-password` | Public forms. Signed-in visitors are redirected to `/home`. |
| `/auth/confirm` | The page email links open. Trades the one-time code for a login session. |
| `/reset-password` | Choose a new password (reached from the reset email). |
| `/home` | Signed-in area. Signed-out visitors are redirected to `/login?next=...`. |

How it fits together:

- `src/proxy.ts` (Next.js 16's name for middleware) refreshes the session and does the quick redirects. It is a convenience, not the security boundary.
- Pages and Server Actions re-check the user with `getUser()` (`src/lib/auth/user.ts`). The real boundary is Postgres Row Level Security.
- Reading the session happens behind `<Suspense>` because the project uses Cache Components. `createClient()` in `src/lib/supabase/server.ts` calls `await io()` for the reason explained there.
- Forms are Server Actions validated with Zod (`src/lib/validation/auth.ts`); messages for Supabase errors live in `src/lib/auth/errors.ts`.

### Supabase dashboard settings for email links

In **Authentication**, **URL Configuration**:

- **Site URL**: `http://localhost:3000` (your real address once deployed).
- **Redirect URLs**: add `http://localhost:3000/**` (and your deployed address with `/**`).

Supabase's built-in email service is for testing only: it sends very few emails per hour and only to addresses of your Supabase organisation's members. Set up custom SMTP before inviting other people. The full launch steps (production project, SMTP, Vercel, final checks) are in [docs/RELEASE.md](docs/RELEASE.md).
