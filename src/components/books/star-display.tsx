// A read-only star rating. The visible stars are decorative; the label says it in words.
export function StarDisplay({ rating }: { rating: number | null }) {
  if (rating === null) return null;
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} className="text-sm leading-none tracking-wider">
      <span aria-hidden="true" className="text-brown">
        {"★".repeat(rating)}
      </span>
      <span aria-hidden="true" className="text-line">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}
