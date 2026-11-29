/** Title and description only. The link is not embedded: it can be a tracker or a personal address. */
export function submissionEmbeddingText({ title, description }) {
  return [title, description].map((part) => String(part ?? '').trim()).filter(Boolean).join('\n\n')
}

export function clipField(value, max) {
  return String(value ?? '').slice(0, max)
}

/** Lower case, punctuation to spaces, for exact-title duplicate checks. Not shown to anyone. */
export function normaliseTitle(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * True when two titles are the same idea in the spelling sense.
 * A short shared word is not enough: the shorter title must be the whole of the other,
 * and at least 24 characters, or the two titles must be equal.
 */
export function titlesLikelyDuplicate(a, b) {
  const x = normaliseTitle(a)
  const y = normaliseTitle(b)
  if (!x || !y) return false
  if (x === y) return true
  const [shorter, longer] = x.length <= y.length ? [x, y] : [y, x]
  if (shorter.length < 24) return false
  return longer.includes(shorter)
}

export function roundDistance(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return undefined
  return Math.round(n * 1000) / 1000
}
