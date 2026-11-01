import { publicName } from './access'
/** Public author labels computed at render time from each member's CURRENT age group (minor or unknown => "Member").
 *  Nothing name-like is stored on the post; a post with no user (deleted account / EXAMPLE seed) uses its stored label. */
export async function authorLabeller(p: any, docs: any[]) {
  const ids = [...new Set(docs.map((d) => (typeof d.user === 'object' ? d.user?.id : d.user)).filter(Boolean))]
  const users = ids.length ? (await p.find({ collection: 'users', where: { id: { in: ids } }, limit: ids.length, depth: 0, overrideAccess: true, select: { displayName: true, ageBand: true } })).docs : []
  const m = new Map(users.map((u: any) => [u.id, publicName(u)]))
  return (d: any) => { const id = typeof d.user === 'object' ? d.user?.id : d.user; return id ? m.get(id) ?? 'Member' : d.authorName || 'Member' }
}
