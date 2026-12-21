// Progress toward the yearly reading goal as a ring (0-100%). The number in the
// middle is capped at 100 like the arc; the real count is shown in the text
// beside it (for example "26 of 24 books").
const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GoalRing({ percent, label, className = "" }: { percent: number; label: string; className?: string }) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={`shrink-0 ${className}`}
    >
      <svg viewBox="0 0 84 84" aria-hidden="true" className="h-full w-full">
        <circle cx="42" cy="42" r={RADIUS} fill="none" strokeWidth="9" className="stroke-sand" />
        {value > 0 && (
          <circle
            cx="42"
            cy="42"
            r={RADIUS}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - value / 100)}
            transform="rotate(-90 42 42)"
            className="stroke-sage-deep"
          />
        )}
        <text x="42" y="48" textAnchor="middle" fontSize="18" fontWeight="600" className="fill-ink font-serif">
          {value}%
        </text>
      </svg>
    </div>
  );
}
