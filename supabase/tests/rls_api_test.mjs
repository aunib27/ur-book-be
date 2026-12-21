// RLS isolation tests (Layer 2: through the real Supabase REST API)
//
// Logs in as two real test users (A and B) and checks that B (and an
// anonymous visitor) cannot read or change A's data through the same API the
// app uses. No dependencies: it uses Node's built-in fetch.
//
// Run from the project root, in a VS Code PowerShell terminal:
//   node --env-file=.env.local supabase/tests/rls_api_test.mjs
//
// Needs these in .env.local (never commit that file):
//   NEXT_PUBLIC_SUPABASE_URL
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
//   TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD
//   TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD
// The two users must already exist (see docs/rls-test-checklist.md).
//
// It creates a few rows for user A, then deletes them again. It never touches
// the shared Open Library books and never prints tokens or passwords.

const env = (name) => {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. See the header of this file.`);
    process.exit(2);
  }
  return v;
};

const URL_BASE = env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
const API_KEY = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
}

async function signIn(email, password) {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  if (!res.ok || !body.access_token) {
    console.error(`Login failed for ${email} (HTTP ${res.status}). Check the test user and password.`);
    process.exit(2);
  }
  return { token: body.access_token, id: body.user.id };
}

// token = null means "anonymous" (publishable key only, no user login).
async function api(token, method, path, body) {
  const headers = { apikey: API_KEY, "Content-Type": "application/json", Prefer: "return=representation" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

const isEmptyList = (r) => r.status < 300 && Array.isArray(r.data) && r.data.length === 0;
const isRejected = (r) => r.status >= 400;
const msg = (r) => `HTTP ${r.status} ${typeof r.data === "string" ? r.data : JSON.stringify(r.data)}`.slice(0, 200);

const A = await signIn(env("TEST_USER_A_EMAIL"), env("TEST_USER_A_PASSWORD"));
const B = await signIn(env("TEST_USER_B_EMAIL"), env("TEST_USER_B_PASSWORD"));
if (A.id === B.id) { console.error("Test users A and B must be different accounts."); process.exit(2); }

const marker = `rls-api-test-${Date.now()}`;
let bookId, userBookId, tagId;

try {
  // ---- A creates a full set of own data -----------------------------------
  let r = await api(A.token, "GET", "profiles?select=id");
  check("A has a profile (signup trigger worked) and sees only it", r.status === 200 && r.data.length === 1 && r.data[0].id === A.id, msg(r));

  r = await api(A.token, "POST", "books", { source: "manual", title: marker, created_by: A.id });
  check("A can create a manual book", r.status === 201, msg(r));
  bookId = r.data?.[0]?.id;
  r = await api(A.token, "POST", "user_books", { book_id: bookId, status: "currently_reading" });
  check("A can add it to the library", r.status === 201, msg(r));
  userBookId = r.data?.[0]?.id;
  r = await api(A.token, "POST", "reading_logs", { user_book_id: userBookId, page: 10, pages_read: 10, logged_on: "2025-01-01" });
  check("A can log progress", r.status === 201, msg(r));
  r = await api(A.token, "POST", "quotes", { user_book_id: userBookId, quote_text: marker });
  check("A can add a quote", r.status === 201, msg(r));
  r = await api(A.token, "POST", "tags", { name: marker });
  check("A can create a tag", r.status === 201, msg(r));
  tagId = r.data?.[0]?.id;
  r = await api(A.token, "POST", "user_book_tags", { user_book_id: userBookId, tag_id: tagId });
  check("A can attach the tag", r.status === 201, msg(r));
  if (!bookId || !userBookId || !tagId) throw new Error("Setup failed, cannot continue the attack tests.");

  r = await api(A.token, "GET", `user_books?id=eq.${userBookId}&select=id`);
  check("A can read own user_book", r.status === 200 && r.data.length === 1, msg(r));

  // ---- B tries to read A's data ---------------------------------------------
  const reads = [
    ["profiles", `profiles?id=eq.${A.id}`],
    ["books (A's manual book)", `books?id=eq.${bookId}`],
    ["user_books", `user_books?id=eq.${userBookId}`],
    ["reading_logs", `reading_logs?user_book_id=eq.${userBookId}`],
    ["quotes", `quotes?user_book_id=eq.${userBookId}`],
    ["tags", `tags?id=eq.${tagId}`],
    ["user_book_tags", `user_book_tags?user_book_id=eq.${userBookId}`],
  ];
  for (const [label, path] of reads) {
    r = await api(B.token, "GET", path);
    check(`B cannot read A's ${label}`, isEmptyList(r), msg(r));
  }

  // ---- B tries to change or delete A's data ---------------------------------
  const writes = [
    ["profile", "profiles", `id=eq.${A.id}`, { display_name: "hacked" }],
    ["manual book", "books", `id=eq.${bookId}`, { title: "hacked" }],
    ["user_book", "user_books", `id=eq.${userBookId}`, { review: "hacked" }],
    ["reading_log", "reading_logs", `user_book_id=eq.${userBookId}`, { page: 999 }],
    ["quote", "quotes", `user_book_id=eq.${userBookId}`, { quote_text: "hacked" }],
    ["tag", "tags", `id=eq.${tagId}`, { name: "hacked" }],
  ];
  for (const [label, table, filter, patch] of writes) {
    r = await api(B.token, "PATCH", `${table}?${filter}`, patch);
    check(`B cannot update A's ${label}`, isEmptyList(r), msg(r));
    if (table !== "profiles") {
      r = await api(B.token, "DELETE", `${table}?${filter}`);
      check(`B cannot delete A's ${label}`, isEmptyList(r), msg(r));
    }
  }
  r = await api(B.token, "DELETE", `user_book_tags?user_book_id=eq.${userBookId}`);
  check("B cannot delete A's tag link", isEmptyList(r), msg(r));

  // ---- the reader's own page count (page_count_override) ------------------------
  r = await api(A.token, "PATCH", `user_books?id=eq.${userBookId}`, { page_count_override: 320 });
  check("A can set own page_count_override", r.status === 200 && r.data?.[0]?.page_count_override === 320, msg(r));
  r = await api(A.token, "PATCH", `user_books?id=eq.${userBookId}`, { page_count_override: 0 });
  check("page_count_override 0 is rejected", isRejected(r), msg(r));
  r = await api(B.token, "PATCH", `user_books?id=eq.${userBookId}`, { page_count_override: 1 });
  check("B cannot change A's page_count_override", isEmptyList(r), msg(r));
  r = await api(B.token, "GET", `user_books?id=eq.${userBookId}&select=page_count_override`);
  check("B cannot read A's page_count_override", isEmptyList(r), msg(r));

  // ---- B tries forged inserts -----------------------------------------------
  r = await api(B.token, "POST", "user_books", { book_id: bookId });
  check("B cannot link a user_book to A's private book", isRejected(r), msg(r));
  r = await api(B.token, "POST", "user_books", { user_id: A.id, book_id: bookId });
  check("B cannot insert a user_book owned by A", isRejected(r), msg(r));
  r = await api(B.token, "POST", "reading_logs", { user_book_id: userBookId, page: 1, pages_read: 1, logged_on: "2025-01-01" });
  check("B cannot log progress on A's book", isRejected(r), msg(r));
  r = await api(B.token, "POST", "reading_logs", { user_id: A.id, user_book_id: userBookId, page: 1, pages_read: 1, logged_on: "2025-01-01" });
  check("B cannot log progress on A's book while claiming to be A", isRejected(r), msg(r));
  r = await api(B.token, "POST", "quotes", { user_book_id: userBookId, quote_text: "x" });
  check("B cannot add a quote to A's book", isRejected(r), msg(r));
  r = await api(B.token, "POST", "user_book_tags", { user_book_id: userBookId, tag_id: tagId });
  check("B cannot attach tags to A's book", isRejected(r), msg(r));
  r = await api(B.token, "POST", "tags", { user_id: A.id, name: marker + "-b" });
  check("B cannot create a tag owned by A", isRejected(r), msg(r));
  r = await api(B.token, "POST", "books", { source: "manual", title: "x", created_by: A.id });
  check("B cannot create a manual book owned by A", isRejected(r), msg(r));
  r = await api(B.token, "POST", "books", { source: "openlibrary", title: "Fake", ol_edition_key: "/books/OLFAKEM" });
  check("B cannot insert a shared Open Library book", isRejected(r), msg(r));
  r = await api(B.token, "POST", "genres", { name: "Hack", slug: "hack" });
  check("B cannot insert a genre", isRejected(r), msg(r));
  r = await api(B.token, "POST", "profiles", { id: crypto.randomUUID() });
  check("B cannot insert a profile", isRejected(r), msg(r));
  r = await api(B.token, "DELETE", `profiles?id=eq.${B.id}`);
  check("B cannot delete own profile", isRejected(r), msg(r));

  // ---- B can still use the app normally ---------------------------------------
  r = await api(B.token, "GET", "genres?select=id");
  check("B can read the genre list (21)", r.status === 200 && r.data.length === 21, msg(r));
  r = await api(B.token, "GET", "profiles?select=id");
  check("B sees only own profile", r.status === 200 && r.data.length === 1 && r.data[0].id === B.id, msg(r));

  // ---- anonymous visitor ------------------------------------------------------
  for (const table of ["profiles", "genres", "books", "user_books", "reading_logs", "quotes", "tags", "user_book_tags"]) {
    r = await api(null, "GET", `${table}?select=*`);
    check(`anonymous cannot read ${table}`, isRejected(r) || isEmptyList(r), msg(r));
  }
  r = await api(null, "POST", "tags", { name: "x" });
  check("anonymous cannot insert", isRejected(r), msg(r));

  // ---- account deletion (delete_own_account) ------------------------------------
  r = await api(null, "POST", "rpc/delete_own_account", {});
  check("anonymous cannot call delete_own_account", isRejected(r), msg(r));
  r = await api(B.token, "POST", "rpc/delete_own_account", { user_id: A.id });
  check("delete_own_account accepts no user id (cannot be aimed at A)", isRejected(r), msg(r));
  r = await api(A.token, "GET", "profiles?select=id");
  check("A still exists after those attempts", r.status === 200 && r.data.length === 1 && r.data[0].id === A.id, msg(r));

  // B (who owns nothing the tests need any more) deletes their own account for real.
  r = await api(B.token, "POST", "rpc/delete_own_account", {});
  check("B can delete their own account", r.status < 300, msg(r));
  const relogin = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: env("TEST_USER_B_EMAIL"), password: env("TEST_USER_B_PASSWORD") }),
  });
  check("B can no longer log in", relogin.status >= 400, `HTTP ${relogin.status}`);
  r = await api(A.token, "GET", `profiles?select=id`);
  check("A is unaffected by B's deletion", r.status === 200 && r.data.length === 1 && r.data[0].id === A.id, msg(r));
  r = await api(A.token, "GET", `user_books?id=eq.${userBookId}&select=id`);
  check("A's data is still intact after B's deletion", r.status === 200 && r.data.length === 1, msg(r));
} catch (e) {
  failed++;
  console.log(`FAIL  test run aborted: ${e.message}`);
} finally {
  // ---- cleanup: A removes the test rows (links, logs and quotes cascade) -----
  if (userBookId) await api(A.token, "DELETE", `user_books?id=eq.${userBookId}`);
  if (tagId) await api(A.token, "DELETE", `tags?id=eq.${tagId}`);
  if (bookId) await api(A.token, "DELETE", `books?id=eq.${bookId}`);
  const left = await api(A.token, "GET", `books?title=eq.${marker}&select=id`);
  check("cleanup: no test rows left behind", left.status === 200 && left.data.length === 0, msg(left));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
