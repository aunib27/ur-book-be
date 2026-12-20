import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";

// The page the links in our emails (sign-up confirmation, password reset)
// open. It trades the one-time code in the link for a real login session,
// then sends the person on. Two link styles are supported:
//   ?token_hash=...&type=...  works on any device or browser
//   ?code=...                 works in the same browser that asked for the email
const EMAIL_OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const code = params.get("code");

  // A password-reset link may only ever lead to the reset form.
  let next = safeNextPath(params.get("next"));
  if (type === "recovery") next = "/reset-password";

  const supabase = await createClient();
  let failed = true;

  if (tokenHash && type && (EMAIL_OTP_TYPES as string[]).includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
    failed = error !== null;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = error !== null;
  }

  // redirect() throws, so it stays outside any try/catch.
  if (failed) redirect("/login?error=link");
  redirect(next);
}
