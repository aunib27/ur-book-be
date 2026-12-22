# Release runbook (M13)

Everything needed to put Ur Book Be on the internet for real users. The code is
ready (M1 to M13 prep); these are the steps that need accounts, dashboards and your
decisions. Do them in order. Items marked **YOU** can't be done from the code.

> Keep the **dev** project (`ur-book-be-dev`) for experiments and tests. Create a
> **separate production** project so test users and real users never mix.

## 0. The code is on GitHub (done)

The repository `aunib27/ur-book-be` is **private** and `main` is pushed. Vercel
deploys it from there. `.env.local` is git-ignored; confirm with
`git ls-files | findstr env` that only `.env.example` shows up. Exports and
backups from reading apps (`*.libak`, `LithiumExport*`, `_incoming/`) are
git-ignored too.

## 1. Production Supabase project (YOU)

1. Supabase dashboard, **New project**. Name `ur-book-be-prod`, a region close to
   your users (and to the Vercel region you pick later), a strong database
   password (store it in a password manager; the app never needs it).
2. **Project Settings, API Keys**: copy the project URL, the **publishable** key and
   the **secret** key. The secret key goes only into Vercel (step 4), never into
   Git, chat or a file in the project.
3. Apply the schema. In VS Code PowerShell, in `C:\dev\ur-book-be`:

   ```powershell
   npx supabase link --project-ref <prod-ref>
   npx supabase db push --remote
   ```

   `link` changes which project **every** CLI command and `npm run test:db`
   targets (it rewrites `supabase/.temp/project-ref`). After this step you are
   pointed at production. To go back to dev: `npx supabase link --project-ref neixkecxrodiukqfryrb`.
4. Run the security tests against production once, then keep the result:

   ```powershell
   npm run test:db
   ```

   Expect `RESULT: all database tests passed.` and only the known advisor warnings
   (see [rls-test-checklist.md](rls-test-checklist.md)). It creates and deletes two
   throwaway users and leaves nothing behind.
5. Do **not** copy dev data. Production starts empty (the 21 genres come with the
   migration).

## 2. Email: custom SMTP (YOU)

Supabase's built-in sender allows about 2 emails an hour and only to members of
your Supabase organisation, so strangers can't sign up without this.

1. Pick a sender service (any that offers SMTP: Resend, Brevo, Postmark, Amazon SES,
   Mailgun...). Verify your sending domain there (they give you DNS records to
   add). Without your own domain, most services only let you send test mail.
2. Supabase, **Authentication, Emails, SMTP Settings**: enable custom SMTP and enter
   host, port, username, password (an API key or SMTP password from the sender),
   and a sender address on your verified domain.
3. Same page, **Rate limits**: raise "emails per hour" to something sensible
   (for example 30 for a small beta).
4. **Email templates** (Authentication, Emails). Replace the two links so they work
   when the person opens the email on a different device than the one they
   signed up on. The app's `/auth/confirm` page supports this style:

   - *Confirm signup*, link:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`
   - *Reset password*, link:
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

   Keep the rest of each template's text as you like.
5. Test: sign up with a real address you own (after step 4 of section 4) and check
   the mail arrives, is not in spam, and the link works from your phone.

## 3. Supabase Auth settings (YOU)

**Authentication, URL Configuration**:

- **Site URL**: your production address, for example `https://yourdomain.com`
  (or the `*.vercel.app` address until you have a domain).
- **Redirect URLs**: add `https://yourdomain.com/**`. Remove any `localhost` entries
  from the *production* project.

**Authentication, Sign In / Providers, Email**: keep **Confirm email** on. Minimum
password length 8 (the app already requires 8).

**Authentication, Passwords**: turn on **Leaked password protection** if your plan
offers it (it is the one advisor warning we can't fix in code).

## 3b. First deploy on the dev Supabase project (optional, before production)

Use this to prove the hosting works before the production project exists. The dev
database and its secret key then sit behind a public address, and Supabase's
built-in email allows only a few emails an hour, so keep sign-ups to your own
test accounts and invite nobody yet.

1. Do section 4 below with the **dev** project's values (`ur-book-be-dev`), with
   `NEXT_PUBLIC_SITE_URL` set to the Vercel address (`https://<name>.vercel.app`,
   no trailing slash). The address is only known once the project exists, so
   create the project, set the variable, then redeploy.
2. Supabase dashboard (dev project), **Authentication, URL Configuration**: set
   **Site URL** to the Vercel address and add `https://<name>.vercel.app/**` to
   **Redirect URLs** (keep the localhost entries for local work).
3. Run `npm run smoke -- https://<name>.vercel.app`. All lines must PASS.
4. On your phone and laptop: sign up with a real address, confirm from the phone,
   add a book, set a page count, download the CSV, then delete the test account.
5. For production later, repeat sections 1 to 4 with the production project and
   remove the localhost redirect entries there.

## 4. Vercel (YOU)

1. **Done:** the Vercel project is already imported from GitHub and deployed at
   https://ur-book-be.vercel.app (Framework: Next.js, auto-detected, no build or
   output overrides). Later pushes to `main` deploy automatically. Check the
   settings below if you ever create the project again.
2. **Environment Variables** (Production). The `NEXT_PUBLIC_` ones are baked in at
   build time, so set them *before* the first deploy (or redeploy after changing):

   | Name | Value | Sensitive? |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | production project URL | no |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | production publishable key | no |
   | `SUPABASE_SECRET_KEY` | production secret key | **yes** (mark Sensitive) |
   | `NEXT_PUBLIC_SITE_URL` | the production address, no trailing slash | no |
   | `OPENLIBRARY_CONTACT_EMAIL` | **Required.** A mailbox you control (Open Library asks heavy users to identify themselves). It is sent only in the `User-Agent` header of requests to Open Library, so they can see it. Set it in Vercel yourself; never commit the value | no |

   Never add the secret key to Preview environments unless you point those at a
   non-production project.
3. Region: choose the Vercel function region closest to the Supabase region
   (Project Settings, Functions).
4. Deploy. Then, from your computer:

   ```powershell
   npm run smoke -- https://yourdomain.com
   ```

   It checks the public pages, redirects, API protection, security headers,
   `robots.txt` and that no secret text reaches the browser. All lines must PASS.
5. **Domain** (optional): Vercel, Settings, Domains, add it and follow the DNS
   instructions. Then update Site URL, Redirect URLs and `NEXT_PUBLIC_SITE_URL`
   to the final address and redeploy.

## 5. Final checks on production (YOU, with the real site)

Use a real email address and your own phone:

- [ ] Sign up, receive the email, confirm from the **phone** link, land signed in.
- [ ] Forgot password: mail arrives, link opens the reset form, new password works.
- [ ] Add a book from Open Library search (covers load), add one by hand.
- [ ] Change status, set progress, write a review, add a quote and a tag.
- [ ] Bookshelf, Statistics, and the yearly goal show the right numbers.
- [ ] Settings, **Download CSV**: opens correctly in Excel and Google Sheets
      (UTF-8, Bangla text readable).
- [ ] **Delete account** on a throwaway account: you are signed out, logging in
      fails, and (Supabase, Table Editor) no rows remain for that user.
- [ ] Check at ~375px (phone) and desktop. A screen-reader pass (NVDA or VoiceOver)
      on sign-up and add-book is recommended.
- [ ] Set `CONTACT_EMAIL` in `src/lib/site-info.ts` to a real mailbox so the
      Privacy and Terms pages show a contact line (then redeploy).
- [ ] Read Privacy and Terms once more; they are plain-language drafts, not legal
      advice. Adjust to your situation and local law.

## 6. Inviting beta users

Share the address with a few people first. Watch Supabase (Authentication, Users;
Logs) and Vercel (Logs) for errors for a few days. Because every user's data is
private by design, you can't see anyone's library, which is intended. Ask beta
users to report problems by describing what they did.

## Rollback and safety

- **Bad deploy**: Vercel, Deployments, pick the previous good one, **Promote to
  Production** (instant, no data change).
- **Bad migration**: never edit an applied migration. Write a new corrective one.
  Supabase keeps daily backups on paid plans; the free plan has none, so export
  anything important before risky changes.
- **Leaked secret key**: Supabase, Project Settings, API Keys, rotate the secret
  key, update it in Vercel, redeploy.
- **Abuse**: search is rate limited per user (30 per minute, per server instance).
  If you ever need stricter limits, move the limiter to a shared store.

## What the code already does for release

- Security headers on every response (`next.config.ts`), `robots.txt`, `noindex`
  on signed-in pages.
- RLS on every table, tested with `npm run test:db` (SQL, API and advisor layers).
- Accessibility: Lighthouse 100 on all pages; skip link; focus moves to form errors.
- Account deletion and CSV export (the user's data rights).
- No analytics or trackers.
