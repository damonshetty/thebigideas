/** Fixed sliding-window limiter, in memory (single process; move to Postgres/Redis before deploy). */
const store = new Map<string, number[]>()
export function limit(key: string, max: number, windowSec: number, now = Date.now()) {
  const w = windowSec * 1000
  const arr = (store.get(key) ?? []).filter((t) => now - t < w)
  if (arr.length >= max) { store.set(key, arr); return false }
  arr.push(now); store.set(key, arr); return true
}
export const clientIp = (h: Headers) => (h.get('cf-connecting-ip') || (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local')
