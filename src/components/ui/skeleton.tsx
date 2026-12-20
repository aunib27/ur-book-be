// Grey placeholder blocks shown while a section streams in (the "loading
// state"). The pulse is skipped for people who prefer reduced motion.
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-input bg-line/70 motion-safe:animate-pulse ${className}`} />;
}

// Stands in for a form with `fields` inputs and a button.
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
