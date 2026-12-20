// The shape every auth Server Action returns to its form.
// Passwords are never put in `values`, so they are never sent back to the page.
export type FormState = {
  status: "idle" | "error" | "success";
  /** A message for the whole form (shown in a banner). */
  message?: string;
  /** One message per field name, shown under that field. */
  fieldErrors?: Record<string, string>;
  /** Text to refill into the form after an error. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
