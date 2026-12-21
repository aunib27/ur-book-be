import type { ReactNode } from "react";

type TextFieldProps = {
  label: string;
  name: string;
  /** Override when the same field appears more than once on a page (ids must be unique). */
  id?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  maxLength?: number;
  /** Something placed inside the right edge of the input (e.g. a show/hide button). */
  endAdornment?: ReactNode;
};

// A labelled text input with an optional hint and error message.
// The label is always visible and tied to the input, and the error is linked
// with aria-describedby so screen readers announce it.
export function TextField({
  label,
  name,
  id: idOverride,
  type = "text",
  autoComplete,
  defaultValue,
  error,
  hint,
  required = false,
  maxLength,
  endAdornment,
}: TextFieldProps) {
  const id = idOverride ?? `field-${name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          defaultValue={defaultValue}
          required={required}
          maxLength={maxLength}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm transition-colors placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
            error ? "border-danger" : "border-line hover:border-sage"
          } ${endAdornment ? "pr-16" : ""}`}
        />
        {endAdornment && <div className="absolute inset-y-0 right-1.5 flex items-center">{endAdornment}</div>}
      </div>
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
