import { RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_COMMANDS } from "@kudoz/shared";

/**
 * Sliding window rate limiter.
 * Tracks command timestamps per user in memory.
 * 20 commands per 60 seconds per user.
 */

const MAX_USERS_TRACKED = 10_000;
const userTimestamps = new Map<string, number[]>();

export function checkRateLimit(userId: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Guard against unbounded map growth
  if (userTimestamps.size > MAX_USERS_TRACKED) {
    userTimestamps.clear();
  }

  // Get existing timestamps, filter to current window
  let timestamps = userTimestamps.get(userId) || [];
  timestamps = timestamps.filter((t) => t > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_COMMANDS) {
    // Oldest timestamp in window - calculate when it expires
    const oldestInWindow = timestamps[0];
    const retryAfterMs = oldestInWindow + RATE_LIMIT_WINDOW_MS - now;
    return { allowed: false, retryAfterMs };
  }

  timestamps.push(now);
  userTimestamps.set(userId, timestamps);
  return { allowed: true, retryAfterMs: 0 };
}

/**
 * Periodic cleanup of stale entries (call every few minutes)
 */
export function cleanupRateLimits(): void {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  for (const [userId, timestamps] of userTimestamps.entries()) {
    const active = timestamps.filter((t) => t > windowStart);
    if (active.length === 0) {
      userTimestamps.delete(userId);
    } else {
      userTimestamps.set(userId, active);
    }
  }
}
