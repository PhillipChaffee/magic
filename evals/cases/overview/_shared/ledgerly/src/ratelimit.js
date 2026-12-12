// Token bucket per account: up to CAPACITY requests in a burst, refilled at
// REFILL_PER_SEC tokens a second.
const CAPACITY = 20;
const REFILL_PER_SEC = 2;
const buckets = new Map();

export function allow(accountId, now = Date.now()) {
  const bucket = buckets.get(accountId) ?? { tokens: CAPACITY, at: now };
  const elapsed = (now - bucket.at) / 1000;
  bucket.tokens = Math.min(CAPACITY, bucket.tokens + elapsed * REFILL_PER_SEC);
  bucket.at = now;
  buckets.set(accountId, bucket);
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}
