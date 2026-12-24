// One process serves the current deployment. Keep no permanent identifiers and
// cap local memory even when client addresses change frequently.
const buckets = new Map<string, { last: number; remaining: number }>();
export function allowFeedRequest(key: string, now = Date.now()) {
  const previous = buckets.get(key);
  const remaining = previous
    ? Math.min(40, previous.remaining + Math.max(0, now - previous.last) / 200)
    : 40;
  if (remaining < 1) return false;
  buckets.delete(key);
  if (buckets.size >= 4096) buckets.delete(buckets.keys().next().value!);
  buckets.set(key, { last: now, remaining: remaining - 1 });
  return true;
}
