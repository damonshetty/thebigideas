/** Per-IP throttle: 100 hits per 10 minutes. In-memory (fine for one process; use Redis/Postgres when deployed). */
const WINDOW = 10 * 60 * 1000, LIMIT = 100
const buckets = new Map<string, number[]>()
export function allowHit(ip: string, now = Date.now()) {
  const arr = (buckets.get(ip) ?? []).filter((t) => now - t < WINDOW)
  if (arr.length >= LIMIT) { buckets.set(ip, arr); return false }
  arr.push(now); buckets.set(ip, arr); return true
}
/** Any UA containing "bot" (our test/verify browsers, crawlers) is never counted. */
export const isBotUA = (ua: string | null) => !ua || /bot|crawl|spider|headless|lighthouse/i.test(ua)
