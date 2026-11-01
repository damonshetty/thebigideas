/** Data-quality summary per idea (pure). Criteria with no confirmed fact are "missing". */
export const CRITERIA_KEYS = ['reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality'] as const
export type FactRow = { ideaId: number; supports: string | null; kind: string; status: string; checkedOn?: string | null }
export type IdeaRow = { id: number; title: string; slug: string; status: string; isExample: boolean }
export function quality(ideas: IdeaRow[], facts: FactRow[], openLeads: Map<number, number>, today = new Date(), staleDays = 365) {
  return ideas.map((i) => {
    const mine = facts.filter((f) => f.ideaId === i.id && f.status === 'confirmed')
    const counts = Object.fromEntries(CRITERIA_KEYS.map((k) => [k, mine.filter((f) => f.kind !== 'downside' && f.supports === k).length])) as Record<string, number>
    const missing = CRITERIA_KEYS.filter((k) => !counts[k])
    const stale = mine.filter((f) => f.checkedOn && (today.getTime() - new Date(f.checkedOn).getTime()) / 864e5 > staleDays).length
    return { ...i, counts, missing, covered: 6 - missing.length, downsides: mine.filter((f) => f.kind === 'downside').length, stale, openLeads: openLeads.get(i.id) ?? 0 }
  }).sort((a, b) => a.covered - b.covered || a.title.localeCompare(b.title))
}
export function gapTotals(rows: ReturnType<typeof quality>) {
  return Object.fromEntries(CRITERIA_KEYS.map((k) => [k, rows.filter((r) => r.missing.includes(k)).length])) as Record<string, number>
}
