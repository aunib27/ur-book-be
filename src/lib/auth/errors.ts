import type { AuthError } from "@supabase/supabase-js";

// Turns Supabase's technical auth errors into friendly sentences.
// We deliberately never show error.message, which can be technical or reveal
// more than it should.
export function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match. Check them and try again.";
    case "email_not_confirmed":
      return "Please confirm your email first. Open the link we sent you when you signed up.";
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a minute and try again.";
    case "over_email_send_rate_limit":
      return "We've sent several emails recently. Please wait a while before asking for another.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one with letters and numbers.";
    case "same_password":
      return "Choose a password that is different from your current one.";
    case "signup_disabled":
      return "New sign-ups are closed right now.";
    case "email_address_invalid":
      return "That email address doesn't look right. Check it and try again.";
    case "email_address_not_authorized":
      return "We can't send email to that address yet because the email service is still in test mode. Try another address.";
    default:
      return error.status !== undefined && error.status >= 500
        ? "Something went wrong on our side. Please try again in a moment."
        : "Something went wrong. Please try again.";
  }
}
