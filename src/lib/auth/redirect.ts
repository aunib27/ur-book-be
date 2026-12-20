// Login can send people on to the page they originally wanted (?next=/library).
// That value comes from the URL, so it must never be allowed to point at
// another website ("open redirect"). Only plain paths on this site pass.

const AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/auth"];

export function safeNextPath(value: string | null | undefined, fallback = "/home"): string {
  if (!value) return fallback;
  // "//evil.com" and "/\evil.com" are treated by browsers as other websites.
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;

  try {
    const url = new URL(value, "http://placeholder.invalid");
    if (url.origin !== "http://placeholder.invalid") return fallback;
    if (AUTH_PATHS.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
