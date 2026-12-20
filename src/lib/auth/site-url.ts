import "server-only";
import { headers } from "next/headers";

// The public address of this site, used inside auth emails
// (confirmation and password-reset links point back here).
// NEXT_PUBLIC_SITE_URL is preferred because request headers can be forged.
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
