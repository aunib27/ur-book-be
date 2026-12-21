// Post-deploy smoke test: checks a RUNNING site from the outside, with plain
// HTTP requests only. It needs no keys and creates no data, so it is safe to
// point at production.
//
//   npm run smoke                      -> http://localhost:3000
//   npm run smoke -- https://your.site -> your deployed address
//
// Exit code 0 = all checks passed, 1 = something failed.

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
};
const get = (path, init = {}) => fetch(base + path, { redirect: "manual", ...init });

console.log(`Smoke test against ${base}\n`);

// 1. Public pages load.
for (const [path, text] of [["/", "Ur_book_Be"], ["/login", "Log in"], ["/signup", "reading journal"], ["/forgot-password", "password"], ["/privacy", "What we store"], ["/terms", "Terms of use"]]) {
  const r = await get(path);
  const html = await r.text();
  check(`${path} loads (200) and looks right`, r.status === 200 && html.includes(text), `HTTP ${r.status}`);
}

// 2. Private pages send signed-out visitors to the login page.
for (const path of ["/home", "/library", "/library/add", "/bookshelf", "/statistics", "/settings"]) {
  const r = await get(path);
  const to = r.headers.get("location") ?? "";
  check(`${path} redirects signed-out visitors to /login`, r.status >= 300 && r.status < 400 && to.includes("/login"), `HTTP ${r.status} ${to}`);
}

// 3. APIs refuse anonymous callers and are never cached.
for (const path of ["/api/books/search?q=hobbit", "/api/export"]) {
  const r = await get(path);
  check(`${path} returns 401 when signed out`, r.status === 401, `HTTP ${r.status}`);
}
const search = await get("/api/books/search?q=hobbit");
check("search API is not cacheable", /no-store|private/.test(search.headers.get("cache-control") ?? ""), search.headers.get("cache-control") ?? "(no header)");

// 4. Unknown address gives the friendly 404.
const nf = await get("/definitely-not-a-page");
check("unknown address shows the 404 page", nf.status === 404 && (await nf.text()).includes("find that page"), `HTTP ${nf.status}`);

// 5. Security headers.
const home = await get("/");
for (const [h, want] of [["x-content-type-options", "nosniff"], ["x-frame-options", "DENY"], ["referrer-policy", "strict-origin-when-cross-origin"], ["permissions-policy", "camera=()"]]) {
  check(`header ${h}`, (home.headers.get(h) ?? "").includes(want), home.headers.get(h) ?? "(missing)");
}

// 6. robots.txt keeps the private areas out of search engines.
const robots = await (await get("/robots.txt")).text();
check("robots.txt disallows the app pages", robots.includes("Disallow: /home") && robots.includes("Disallow: /api/"), robots.slice(0, 120));

// 7. No secret ever reaches the browser: scan the HTML and every script it loads.
const html = await (await get("/login")).text();
const scripts = [...new Set([...html.matchAll(/src="(\/_next\/[^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
let leaked = null;
for (const [name, text] of [["/login HTML", html], ...(await Promise.all(scripts.map(async (s) => [s, await (await get(s)).text()])))]) {
  const hit = text.match(/sb_secret_[A-Za-z0-9_-]{8,}|SUPABASE_SECRET_KEY|service_role/);
  if (hit) { leaked = `${name}: ${hit[0].slice(0, 12)}…`; break; }
}
check(`no secret key text in the page or its ${scripts.length} scripts`, !leaked, leaked ?? "");

// 8. The sign-in confirm link with no code fails politely (no server error).
const confirm = await get("/auth/confirm");
check("/auth/confirm without a code does not crash", confirm.status < 500, `HTTP ${confirm.status}`);

console.log(failed ? `\nRESULT: ${failed} check(s) failed.` : "\nRESULT: all smoke checks passed.");
process.exit(failed ? 1 : 0);
