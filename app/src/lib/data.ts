import { db } from './payload'
import { computeScore } from './scoring'
export const dynamicOpts = { revalidate: 0 }
export async function liveCategories() {
  const p = await db()
  return (await p.find({ collection: 'categories', where: { status: { equals: 'live' } }, sort: 'order', limit: 100, overrideAccess: false })).docs
}
export async function currentMethod() {
  const p = await db()
  const r = await p.find({ collection: 'method-versions', where: { scope: { equals: 'global' }, status: { not_equals: 'retired' } }, sort: '-createdAt', limit: 1 })
  return r.docs[0] ?? null
}
export async function allMethods() {
  const p = await db()
  return (await p.find({ collection: 'method-versions', sort: '-createdAt', limit: 50 })).docs
}
export async function scoreFor(ideaId: number | string) {
  const p = await db()
  const r = await p.find({ collection: 'scores', where: { idea: { equals: ideaId } }, sort: '-computedAt', limit: 1, depth: 1 })
  const s: any = r.docs[0]
  if (!s) return null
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
