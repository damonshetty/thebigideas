/** Rule (Damon, 1 Nov 2026): secondary facts are shown but do not count towards the Score.
 * Every entered sub-score must cite at least one confirmed official or primary fact on the same idea that supports that criterion. Pure, tested. */
export type EvFact = { id: number | string; idea: number | string; status?: string; sourceType?: string; kind?: string | null; supports?: string | null }
export type EvSub = { key: string; value?: number | null; evidence?: (number | string | { id: number | string })[] | null }
export const SCORING_SOURCES = ['official', 'primary'] as const
export const countsForScore = (f: EvFact, ideaId: number | string, key: string) =>
  String(f.idea) === String(ideaId) && f.status === 'confirmed' && (SCORING_SOURCES as readonly string[]).includes(f.sourceType ?? '') && (f.kind ?? 'impact') !== 'downside' && f.supports === key
export const evidenceIds = (s: EvSub) => (s.evidence ?? []).map((e) => (typeof e === 'object' && e ? e.id : e))
export type EvScore = { id: number | string; idea: number | string; subScores?: EvSub[] }
export const scoresCiting = (factId: number | string, scores: EvScore[]) =>
  scores.filter((sc) => (sc.subScores ?? []).some((x) => evidenceIds(x).map(String).includes(String(factId))))
/** Scores that would lose qualifying evidence if fact `factId` became `next` (null = deleted). Pure, tested. */
export function factChangeBreaks(factId: number | string, next: EvFact | null, scores: EvScore[], facts: EvFact[]) {
  const after = [...facts.filter((f) => String(f.id) !== String(factId)), ...(next ? [next] : [])]
  return scoresCiting(factId, scores).filter((sc) => scoreEvidenceProblems(sc.idea, sc.subScores ?? [], after).length > scoreEvidenceProblems(sc.idea, sc.subScores ?? [], facts).length)
}
/** Returns one problem message per sub-score that has a value but no qualifying fact. Empty array = OK. */
export function scoreEvidenceProblems(ideaId: number | string, subs: EvSub[], facts: EvFact[]): string[] {
  const byId = new Map(facts.map((f) => [String(f.id), f]))
  return subs.filter((s) => s.value != null).flatMap((s) => {
    const ids = evidenceIds(s), cited = ids.map((id) => byId.get(String(id))).filter(Boolean) as EvFact[]
    if (cited.some((f) => countsForScore(f, ideaId, s.key))) return []
    const why = ids.length && !cited.length ? 'cites only facts that no longer exist (deleted)' : !cited.length ? 'cites no fact' : cited.some((f) => f.sourceType === 'secondary') ? 'cites only secondary or other non-qualifying facts (secondary facts do not count)' : 'cites no confirmed official or primary fact for this criterion on this idea'
    return [`Sub-score "${s.key}" ${why}. Cite at least one confirmed official or primary fact that supports "${s.key}", or leave the value blank.`]
  })
}
