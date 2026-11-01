/** Method versioning rules. Pure, tested.
 * A version that is in use (trial, approved or retired) is frozen: changing its criteria or weights creates a NEW draft version instead. */
type Crit = { key: string; weight: number | string; label?: string }
export const PUBLIC_STATUSES = ['trial', 'approved', 'retired'] as const
export const isPublicMethod = (status?: string) => (PUBLIC_STATUSES as readonly string[]).includes(status ?? '')
export const criteriaSig = (c: Crit[] = []) => JSON.stringify([...c].map((x) => [x.key, Number(x.weight)]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))))
export const weightsChanged = (before: Crit[] = [], after?: Crit[] | null) => !!after && criteriaSig(before) !== criteriaSig(after)
/** Next free version after `v` ("0.1" -> "0.2", "1" -> "1.1"), skipping any already taken. */
export function nextVersion(v: string, taken: string[] = []) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(v).trim())
  let major = m ? Number(m[1]) : 0, minor = m && m[2] != null ? Number(m[2]) : 0
  const used = new Set(taken.map(String))
  do { minor++ } while (used.has(`${major}.${minor}`))
  return `${major}.${minor}`
}
export const methodPath = (version: string) => `/method/v/${encodeURIComponent(version)}`
/** What changed between two versions' criteria: added, removed and re-weighted criteria. */
export function methodDiff(prev: Crit[] = [], cur: Crit[] = []) {
  const p = new Map(prev.map((c) => [c.key, c])), c = new Map(cur.map((x) => [x.key, x]))
  const out: { key: string; label: string; from: number | null; to: number | null }[] = []
  for (const x of cur) { const o = p.get(x.key); if (!o || Number(o.weight) !== Number(x.weight)) out.push({ key: x.key, label: x.label ?? x.key, from: o ? Number(o.weight) : null, to: Number(x.weight) }) }
  for (const o of prev) if (!c.has(o.key)) out.push({ key: o.key, label: o.label ?? o.key, from: Number(o.weight), to: null })
  return out
}
