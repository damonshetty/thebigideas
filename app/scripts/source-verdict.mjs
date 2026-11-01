// Pure helpers shared by linkcheck.mjs, the /data-quality report and tests.
const norm = (u) => { try { const x = new URL(u); return `${x.host.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}${x.search}` } catch { return u } }
/** ok | redirected | blocked | dead | no-response | not-checked */
export function verdictOf(r) {
  if (!r) return 'not-checked'
  if (r.status === 0) return 'no-response'
  if (r.status === 403 || r.status === 429) return 'blocked'
  if (r.status >= 400) return 'dead'
  if (r.final && norm(r.final) !== norm(r.url ?? '')) return 'redirected'
  return 'ok'
}
export const VERDICT_TEXT = { ok: 'OK', redirected: 'Redirected (check the new page still says the same)', blocked: 'Blocked to bots (check in a browser)', dead: 'Dead or error', 'no-response': 'No response', 'not-checked': 'Not checked' }
export const needsCheck = (v) => !['ok', 'not-checked'].includes(v)
/** Facts whose checkedOn is older than `days` (default 365). */
export const staleFacts = (facts, now = new Date(), days = 365) => facts.filter((f) => f.checkedOn && now.getTime() - new Date(f.checkedOn).getTime() > days * 86400000)
