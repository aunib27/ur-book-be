// Progress toward the yearly reading goal (0-100%).
export function GoalBar({ percent }: { percent: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Goal progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="mt-3 h-3 overflow-hidden rounded-full bg-line"
    >
      <div className="h-full rounded-full bg-sage" style={{ width: `${percent}%` }} />
    </div>
  );
}
