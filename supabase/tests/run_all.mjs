// One-command database test runner for the LINKED hosted project (dev).
//
//   npm run test:db                 -> everything below
//   npm run test:db -- --check-auth -> only check that test users can be created / logged in / deleted
//
// What it does
//   1. Layer 1: runs supabase/tests/rls_isolation.sql through the Supabase CLI
//      (that script rolls back everything it creates).
//   2. Layer 2: creates two TEMPORARY test users, runs rls_api_test.mjs as
//      them against the real REST API, then deletes both users again.
//   3. Runs Supabase's built-in security advisor and fails on ERROR-level findings.
//
// Secrets: the project secret key is fetched from the logged-in Supabase CLI at
// run time, kept only in this process's memory (and the child test process's
// environment), and never printed or written to disk. Test-user passwords are
// random per run and thrown away. Nothing is stored, so nothing can leak.
//
// Requires: `npx supabase login` + `npx supabase link` done (already the case),
// and the migrations pushed to the linked project.

import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const onlyCheckAuth = process.argv.includes("--check-auth");

let failures = 0;
const fail = (msg) => { failures++; console.log(`FAIL  ${msg}`); };
const ok = (msg) => console.log(`PASS  ${msg}`);
const section = (t) => console.log(`\n=== ${t} ===`);

// Runs the project's own Supabase CLI (node_modules/supabase) from the project root.
// Called through node directly (no shell), so arguments are never re-parsed.
const cliEntry = path.join(root, "node_modules", "supabase", "dist", "supabase.js");
function cli(args) {
  const r = spawnSync(process.execPath, [cliEntry, ...args], {
    cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
  });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

// The CLI prints a "Target: ..." line before the JSON; find where the JSON starts.
function parseJson(text) {
  const starts = [text.indexOf("{"), text.indexOf("[")].filter((i) => i >= 0);
  if (!starts.length) return null;
  try { return JSON.parse(text.slice(Math.min(...starts))); } catch { return null; }
}

const queryRows = (args) => parseJson(cli(["db", "query", "--remote", "-o", "json", ...args]).stdout)?.rows;

// ---------------------------------------------------------------------------
// Project connection details, taken from the linked project + CLI login.
// ---------------------------------------------------------------------------
const projectRef = readFileSync(path.join(root, "supabase", ".temp", "project-ref"), "utf8").trim();
const baseUrl = `https://${projectRef}.supabase.co`;

function getKeys() {
  const r = cli(["projects", "api-keys", "--reveal", "-o", "json"]);
  const list = parseJson(r.stdout);
  const pick = (type) => list?.find((k) => k.type === type && typeof k.api_key === "string")?.api_key;
  const publishable = pick("publishable");
  const secret = pick("secret");
  if (!publishable || !secret || secret.includes("·")) {
    console.error("Could not read the project's publishable/secret API keys from the Supabase CLI.");
    console.error("Run `npx supabase login` and `npx supabase link`, then try again.");
    process.exit(2);
  }
  return { publishable, secret };
}

// ---------------------------------------------------------------------------
// Temporary test users (Auth admin API, secret key stays in memory).
// ---------------------------------------------------------------------------
async function adminFetch(secret, method, route, body) {
  const headers = { apikey: secret, "Content-Type": "application/json" };
  if (secret.startsWith("eyJ")) headers.Authorization = `Bearer ${secret}`; // legacy JWT keys
  const res = await fetch(`${baseUrl}/auth/v1/admin/${route}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

async function createTestUser(secret, label) {
  const suffix = randomBytes(5).toString("hex");
  const email = `rls-test-${label}-${suffix}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const r = await adminFetch(secret, "POST", "users", { email, password, email_confirm: true });
  if (r.status >= 300 || !r.data?.id) {
    throw new Error(`could not create test user ${label} (HTTP ${r.status}): ${JSON.stringify(r.data).slice(0, 200)}`);
  }
  return { id: r.data.id, email, password };
}

async function withTestUsers(secret, publishable, fn) {
  const created = [];
  try {
    const a = await createTestUser(secret, "a"); created.push(a);
    const b = await createTestUser(secret, "b"); created.push(b);
    return await fn(a, b);
  } finally {
    for (const u of created) {
      const r = await adminFetch(secret, "DELETE", `users/${u.id}`);
      if (r.status >= 300 && r.status !== 404) {   // 404 = already gone (the API test deletes B on purpose)
        fail(`could not delete temporary test user ${u.id} (HTTP ${r.status}); delete it in Dashboard > Authentication > Users`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------
async function checkAuth(keys) {
  section("Auth check: create, log in and delete temporary users");
  await withTestUsers(keys.secret, keys.publishable, async (a) => {
    ok("temporary users created with the secret key");
    const res = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: keys.publishable, "Content-Type": "application/json" },
      body: JSON.stringify({ email: a.email, password: a.password }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.access_token) ok("test user can log in with the publishable key");
    else fail(`test user login failed (HTTP ${res.status})`);
  });
  if (!failures) ok("temporary users deleted");
}

function layer1() {
  section("Layer 1: SQL isolation tests (rolled back, leaves no data)");
  const probe = queryRows(["--read-only", "select to_regclass('public.user_books') is not null as ready"]);
  if (!probe?.[0]?.ready) {
    console.log("The schema is not on the linked project yet. Apply the migrations first:");
    console.log("  npx supabase db push");
    process.exit(3);
  }
  const r = cli(["db", "query", "--remote", "--yes", "-o", "json", "-f", "supabase/tests/rls_isolation.sql"]);
  const rows = parseJson(r.stdout)?.rows;
  if (!Array.isArray(rows) || !rows.some((x) => "passed" in x)) {
    fail("could not read the test results. Raw CLI output follows:");
    console.log((r.stdout + r.stderr).slice(0, 3000));
    return;
  }
  const bad = rows.filter((x) => x.passed !== true && x.test !== "SUMMARY");
  for (const x of bad) fail(`${x.test}${x.detail ? `  -> ${x.detail}` : ""}`);
  const summary = rows.find((x) => x.test === "SUMMARY");
  if (!bad.length && summary?.passed === true) ok(summary.detail);
  else if (!bad.length) fail(`summary reports a problem: ${summary?.detail}`);
}

async function layer2(keys) {
  section("Layer 2: API isolation tests (temporary users, real REST API)");
  await withTestUsers(keys.secret, keys.publishable, async (a, b) => {
    const r = spawnSync(process.execPath, [path.join(root, "supabase", "tests", "rls_api_test.mjs")], {
      cwd: root, stdio: "inherit",
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: baseUrl,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: keys.publishable,
        TEST_USER_A_EMAIL: a.email, TEST_USER_A_PASSWORD: a.password,
        TEST_USER_B_EMAIL: b.email, TEST_USER_B_PASSWORD: b.password,
      },
    });
    if (r.status !== 0) fail(`API tests exited with code ${r.status}`);
  });
}

function advisors() {
  section("Layer 3: Supabase security advisor (ERROR level fails the run)");
  const r = cli(["db", "advisors", "--remote", "--type", "security", "--level", "warn", "--fail-on", "error", "-o", "json"]);
  const data = parseJson(r.stdout);
  const lints = Array.isArray(data) ? data : data?.lints ?? data?.issues ?? [];
  if (!Array.isArray(lints) || (!lints.length && r.status !== 0)) {
    console.log((r.stdout + r.stderr).slice(0, 2000));
    if (r.status !== 0) fail("security advisor failed or reported errors");
    return;
  }
  for (const l of lints) {
    const level = String(l.level ?? l.severity ?? "").toUpperCase();
    console.log(`${level.padEnd(5)} ${l.title ?? l.name ?? ""} ${l.detail ?? l.description ?? ""}`.trim().slice(0, 300));
  }
  if (r.status !== 0) fail("security advisor reported ERROR-level findings");
  else ok(`security advisor: no errors (${lints.length} warning(s) listed above)`);
}

// ---------------------------------------------------------------------------
const keys = getKeys();
if (onlyCheckAuth) {
  await checkAuth(keys);
} else {
  layer1();
  await layer2(keys);
  advisors();
}

console.log(failures ? `\nRESULT: ${failures} problem(s). See FAIL lines above.` : "\nRESULT: all database tests passed.");
process.exit(failures ? 1 : 0);
