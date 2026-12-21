// A small "sliding window" rate limiter: at most `limit` hits per `windowMs`
// for each key (we use the signed-in user's id).
//
// HONEST LIMITS: the counters live in this server process's memory. On a
// serverless host (Vercel) several instances can run at once, and each has its
// own counters, and they reset when an instance restarts. So this is a basic
// guard against a runaway script or a stuck loop, which is what the Blueprint
// asks for ("basic rate limiting"). It is NOT a defence against a determined
// attacker; a shared store (database/Redis) would be needed for that. The
// endpoint is also signed-in only, which already keeps anonymous abuse out.

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function createRateLimiter(options: { limit: number; windowMs: number; maxKeys?: number }) {
  const { limit, windowMs, maxKeys = 5000 } = options;
  const hits = new Map<string, number[]>(); // key -> timestamps (ms) inside the window, oldest first

  return {
    /** Records one hit for `key` and says whether it is allowed. Rejected hits are not counted. */
    check(key: string, now: number = Date.now()): RateLimitResult {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        // The oldest hit leaves the window at recent[0] + windowMs.
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
      }
      recent.push(now);
      // Re-insert so the most recently used key is last (Map keeps insertion order).
      hits.delete(key);
      hits.set(key, recent);
      // Keep memory bounded: forget the least recently used keys.
      while (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest === undefined) break;
        hits.delete(oldest);
      }
      return { allowed: true };
    },
  };
}
