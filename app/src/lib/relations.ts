/** Pure filters for the "Built on" family tree and the For / Against panel. Unsourced items are never public. */
const isHttp = (u?: string | null) => !!u && /^https?:\/\//i.test(u)
export const RELATION_LABEL: Record<string, [string, string]> = {
  // [label when viewing the FROM idea, label when viewing the TO idea]
  built_on: ['Built on', 'Built upon by'], improved_on: ['Improved on', 'Improved by'], combined: ['Combines', 'Combined into'],
  inspired_by: ['Inspired by', 'Inspired'], enabled_by: ['Made possible by', 'Made possible'],
}
export type Link = { id: any; from: any; to: any; relation: string; status?: string; sourceUrl?: string | null; sourceTitle?: string | null; checkedOn?: string | null; note?: string | null; isExample?: boolean }
const idOf = (x: any) => String(x?.id ?? x)
/** Public links around one idea: confirmed, sourced (http + checked date), both ends published. */
export function familyTree(ideaId: any, links: Link[], published: Set<string>) {
  const me = String(ideaId)
  const ok = links.filter((l) => l.status === 'confirmed' && isHttp(l.sourceUrl) && !!l.checkedOn && idOf(l.from) !== idOf(l.to)
    && published.has(idOf(l.from)) && published.has(idOf(l.to)))
  const parents = ok.filter((l) => idOf(l.from) === me).map((l) => ({ link: l, other: l.to, label: RELATION_LABEL[l.relation]?.[0] ?? l.relation }))
  const children = ok.filter((l) => idOf(l.to) === me).map((l) => ({ link: l, other: l.from, label: RELATION_LABEL[l.relation]?.[1] ?? l.relation }))
  return { parents, children, hidden: links.length - ok.length }
}
export type Arg = { id: any; side: 'for' | 'against'; kind: 'sourced' | 'opinion'; text: string; status?: string; fact?: any; sourceUrl?: string | null; checkedOn?: string | null; authorName?: string | null; user?: any; isExample?: boolean }
/** A sourced point needs a confirmed fact, or an http source with a checked-on date. Opinion points must be published (moderated) and come from a member. */
export function isPublicArg(a: Arg) {
  if (a.status !== 'published' || !a.text?.trim()) return false
  if (a.kind === 'sourced') return (a.fact && typeof a.fact === 'object' ? a.fact.status === 'confirmed' && isHttp(a.fact.sourceUrl) : false) || (isHttp(a.sourceUrl) && !!a.checkedOn)
  if (a.kind === 'opinion') return !!(a.user || a.authorName)
  return false
}
export function forAgainst(args: Arg[]) {
  const pub = args.filter(isPublicArg)
  const order = (x: Arg[]) => [...x.filter((a) => a.kind === 'sourced'), ...x.filter((a) => a.kind === 'opinion')]
  return { for: order(pub.filter((a) => a.side === 'for')), against: order(pub.filter((a) => a.side === 'against')) }
}
