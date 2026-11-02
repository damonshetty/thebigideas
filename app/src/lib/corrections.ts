/** Validation for "suggest a source or correction". Pure, so it is unit-tested. Keeps only the minimum data. */
export type CorrectionInput = { sourceUrl: string | null; note: string }
export function parseCorrection(b: any): { ok: true; data: CorrectionInput } | { ok: false; error: string } {
  const note = String(b?.note ?? '').replace(/\u0000/g, '').trim()
  if (note.length < 10 || note.length > 2000) return { ok: false, error: 'Please write a note of 10 to 2,000 characters.' }
  const raw = String(b?.sourceUrl ?? '').trim()
  if (!raw) return { ok: true, data: { sourceUrl: null, note } }
  if (raw.length > 500) return { ok: false, error: 'The source link is too long.' }
  let u: URL
  try { u = new URL(raw) } catch { return { ok: false, error: 'The source link must be a full web address starting with https:// or http://.' } }
  if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) return { ok: false, error: 'The source link must be a full web address starting with https:// or http://.' }
  return { ok: true, data: { sourceUrl: u.toString(), note } }
}
/** Public duplicate-check payload: titles and links only (no summary, scores or flags). */
export const similarPayload = (hits: { slug: string; title: string }[]) => hits.map((h) => ({ slug: h.slug, title: h.title }))
