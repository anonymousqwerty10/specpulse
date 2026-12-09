// src/lib/rate-limit.ts
const windowMap = new Map<string, number[]>();

export function checkRateLimit(identifier: string): { allowed: boolean; remaining: number } {
  const maxReqs = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 120);
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
  const now = Date.now();
  const timestamps = (windowMap.get(identifier) ?? []).filter((t) => now - t < windowMs);

  if (timestamps.length >= maxReqs) {
    windowMap.set(identifier, timestamps);
    return { allowed: false, remaining: 0 };
  }

  timestamps.push(now);
  windowMap.set(identifier, timestamps);
  return { allowed: true, remaining: maxReqs - timestamps.length };
}

