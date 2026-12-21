type TextAreaProps = {
  label: string;
  name: string;
  /** Override when the same field appears more than once on a page (ids must be unique). */
  id?: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  maxLength?: number;
  rows?: number;
};

// Same look and accessibility wiring as TextField, for longer text.
export function TextArea({ label, name, id: idOverride, defaultValue, error, hint, maxLength, rows = 5 }: TextAreaProps) {
  const id = idOverride ?? `field-${name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        <span className="font-normal text-muted"> (optional)</span>
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`mt-1.5 block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
          error ? "border-danger" : "border-line hover:border-sage"
        }`}
      />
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
