"use client";

// 1-5 star rating built from real radio buttons, so it works with the
// keyboard (Tab to the group, arrow keys to change) and with screen readers.
// The chosen value is submitted with the form as `name`; "" means no rating.
export function StarRating({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-ink">
        Rating<span className="font-normal text-muted"> (optional)</span>
      </legend>
      <div className="mt-1.5 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = value !== null && n <= value;
          return (
            <label
              key={n}
              className="cursor-pointer rounded p-0.5 text-3xl leading-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-brown"
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={value === n}
                onChange={() => onChange(n)}
                className="sr-only"
              />
              <span aria-hidden="true" className={filled ? "text-brown" : "text-line"}>
                ★
              </span>
              <span className="sr-only">
                {n} {n === 1 ? "star" : "stars"}
              </span>
            </label>
          );
        })}
        {value !== null && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ml-2 inline-flex min-h-11 min-w-11 items-center justify-center px-1 py-1 text-sm text-muted underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Clear
          </button>
        )}
      </div>
      {/* Submitted when no star is chosen, so clearing a rating is saved too. */}
      {value === null && <input type="hidden" name={name} value="" />}
    </fieldset>
  );
}
