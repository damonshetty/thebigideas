import { db } from './payload'
import { countHowFacts } from './howItWorks'
import { computeScore } from './scoring'
export const dynamicOpts = { revalidate: 0 }
export async function liveCategories() {
  const p = await db()
  return (await p.find({ collection: 'categories', where: { status: { equals: 'live' } }, sort: 'order', limit: 100, overrideAccess: false })).docs
}
export async function currentMethod() {
  const p = await db()
  const r = await p.find({ collection: 'method-versions', where: { scope: { equals: 'global' }, status: { in: ['trial', 'approved'] } }, sort: '-createdAt', limit: 1 })
  return r.docs[0] ?? null
}
export async function allMethods() {
  const p = await db()
  return (await p.find({ collection: 'method-versions', where: { status: { in: ['trial', 'approved', 'retired'] } }, sort: '-createdAt', limit: 200 })).docs
}
/** One public (non-draft) method version by its version string. */
export async function methodByVersion(version: string) {
  const p = await db()
  return (await p.find({ collection: 'method-versions', where: { and: [{ version: { equals: version } }, { status: { in: ['trial', 'approved', 'retired'] } }] }, limit: 1 })).docs[0] ?? null
}
export async function scoreFor(ideaId: number | string) {
  const p = await db()
  const r = await p.find({ collection: 'scores', where: { idea: { equals: ideaId } }, sort: '-computedAt', limit: 1, depth: 1 })
  const s: any = r.docs[0]
  if (!s) return null
  // Never show an EXAMPLE score on a real idea (the /data-quality page flags these).
  if (s.isExample && typeof s.idea === 'object' && s.idea && !s.idea.isExample) return null
  const mv: any = s.methodVersion
  const calc = computeScore(mv.criteria.map((c: any) => ({ key: c.key, weight: c.weight })), s.subScores ?? [])
  return { doc: s, method: mv, calc }
}
import { siteConfig } from './siteConfig'
import { peoplesScore, anomaly, type Ballot } from './votes'
export async function ballotsFor(ids: (number | string)[]) {
  const m = new Map<string, Ballot[]>()
  if (!ids.length) return m
  const p = await db()
  const { rows } = await (p.db as any).pool.query(
    'SELECT v.idea_id, v.created_at, u.created_at AS user_created_at FROM votes v JOIN users u ON u.id = v.user_id WHERE v.idea_id = ANY($1)', [ids.map(Number)])
  for (const r of rows) { const k = String(r.idea_id); if (!m.has(k)) m.set(k, []); m.get(k)!.push({ createdAt: r.created_at, userCreatedAt: r.user_created_at }) }
  return m
}
export async function peoples(ids: (number | string)[]) {
  const b = await ballotsFor(ids)
  return new Map(ids.map((id) => { const x = b.get(String(id)) ?? []; return [String(id), { ...peoplesScore(x, { halfLifeDays: siteConfig.voteHalfLifeDays, minBallots: siteConfig.minBallots }), anomaly: anomaly(x, siteConfig.anomaly) }] }))
}
export const sortPeoples = (ideas: any[], pm: Map<string, any>) => ideas.sort((a, b) => {
  const A = pm.get(String(a.id)), B = pm.get(String(b.id))
  return (Number(B.shown) - Number(A.shown)) || (B.shown ? B.weighted - A.weighted : B.ballots - A.ballots)
})
export async function currentUser() {
  const { headers } = await import('next/headers')
  const p = await db()
  return (await p.auth({ headers: await headers() })).user as any
}
export async function voteCounts(ids: (number | string)[]) {
  if (!ids.length) return new Map<string, number>()
  const p = await db()
  const { rows } = await (p.db as any).pool.query(
    'SELECT idea_id, count(*)::int n FROM votes WHERE idea_id = ANY($1) GROUP BY idea_id', [ids.map(Number)])
  return new Map<string, number>(rows.map((r: any) => [String(r.idea_id), r.n]))
}
export async function publishedIdeas(where: any = {}) {
  const p = await db()
  return (await p.find({ collection: 'ideas', where: { and: [{ status: { equals: 'published' } }, where] }, limit: 200, depth: 1, overrideAccess: false })).docs
}
export async function scoreHistory(ideaId: number | string) {
  const p = await db()
  const r = await p.find({ collection: 'scores', where: { idea: { equals: ideaId } }, sort: '-computedAt', limit: 50, depth: 1 })
  return r.docs.map((s: any) => ({ computedAt: s.computedAt, version: s.methodVersion?.version ?? '?', isExample: !!s.isExample, subs: s.subScores ?? [],
    calc: computeScore(s.methodVersion.criteria.map((c: any) => ({ key: c.key, weight: c.weight })), s.subScores ?? []) }))
}
export async function factStats(ids: (number | string)[]) {
  if (!ids.length) return new Map<string, { n: number; last: string | null }>()
  const p = await db()
  const { rows } = await (p.db as any).pool.query(
    `SELECT idea_id, count(*)::int n, max(checked_on) last FROM facts WHERE status='confirmed' AND coalesce(kind::text,'fact')<>'downside' AND idea_id = ANY($1) GROUP BY idea_id`, [ids.map(Number)])
  return new Map<string, { n: number; last: string | null }>(rows.map((r: any) => [String(r.idea_id), { n: r.n, last: r.last ? new Date(r.last).toISOString() : null }]))
}
/** EXAMPLE ideas/scores are layout-only and never ranked. */
export const rankable = (r: { i: any; s: any }) => !!r.s && !r.i?.isExample && !r.s.doc?.isExample
/** Top scored ideas across all scored categories (published only), best lower bound first. */
export async function topScored(n = 10) {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const rows = (await Promise.all(ideas.map(async (i) => ({ i, s: await scoreFor(i.id) })))).filter(rankable)
  rows.sort((a, b) => (b.s!.calc.total ?? b.s!.calc.low) - (a.s!.calc.total ?? a.s!.calc.low))
  return rows.slice(0, n)
}
/** Real counts for the "How this ranking works" box: publicly shown confirmed facts, ballots, and their latest dates. */
export async function howStats(ids: (number | string)[]) {
  if (!ids.length) return { facts: 0, lastFact: null as string | null, ballots: 0, lastBallot: null as string | null }
  const p = await db(); const pool = (p.db as any).pool; const n = ids.map(Number)
  const rows = (await pool.query(`SELECT f.kind::text AS kind, f.confirmed_at, i.is_example FROM facts f JOIN ideas i ON i.id = f.idea_id WHERE f.status='confirmed' AND f.source_type IN ('official','primary','secondary') AND f.idea_id = ANY($1)`, [n])).rows
  const f = countHowFacts(rows.map((r: any) => ({ kind: r.kind, confirmedAt: r.confirmed_at, isExample: r.is_example })))
  const v = (await pool.query('SELECT count(*)::int n, max(created_at) last FROM votes WHERE idea_id = ANY($1)', [n])).rows[0]
  const iso = (d: any) => (d ? new Date(d).toISOString() : null)
  return { facts: f.n, lastFact: f.last, ballots: v.n as number, lastBallot: iso(v.last) }
}
