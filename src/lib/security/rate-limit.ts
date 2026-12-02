export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface Bucket {
  timestamps: number[];
  windowMs: number;
}

const MAX_BUCKETS = 5000;
const buckets = new Map<string, Bucket>();

function pruneExpiredBuckets(now: number): void {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.timestamps.filter((ts) => ts > now - bucket.windowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}

/**
 * In-memory sliding-window rate limiter with bounded bucket eviction.
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
}): RateLimitResult {
  const now = params.now ?? Date.now();
  pruneExpiredBuckets(now);

  const windowStart = now - params.windowMs;
  const existing = buckets.get(params.key) ?? {
    timestamps: [],
    windowMs: params.windowMs,
  };
  const activeTimestamps = existing.timestamps.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= params.limit) {
    const oldest = activeTimestamps[0] ?? now;
    buckets.set(params.key, {
      timestamps: activeTimestamps,
      windowMs: params.windowMs,
    });
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + params.windowMs,
    };
  }

  activeTimestamps.push(now);
  buckets.set(params.key, {
    timestamps: activeTimestamps,
    windowMs: params.windowMs,
  });

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - activeTimestamps.length),
    resetAt: (activeTimestamps[0] ?? now) + params.windowMs,
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

export function extractClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
