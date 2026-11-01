/** "Who invented X" view: sourced credits and confirmed, sourced facts ONLY. Pure, tested.
 * The page query already asks for confirmed facts; this filter is a second guard so an unconfirmed or lead fact can never render. */
import { publicCredits } from './insights'
export const SHOWN_SOURCE_TYPES = ['official', 'primary', 'secondary']
export const showableFact = (f: any) => f?.status === 'confirmed' && SHOWN_SOURCE_TYPES.includes(f.sourceType) && /^https?:\/\//i.test(f.sourceUrl ?? '') && !!f.checkedOn
/** Indexable only with at least one sourced credit, and never for EXAMPLE or user-submitted ideas. */
export const whoInventedIndexable = (idea: any) => !!idea && !idea.isExample && idea.type !== 'user_submitted' && publicCredits(idea.credits, idea.creditType).list.length > 0
export function whoInvented(idea: any, facts: any[]) {
  const credits = publicCredits(idea?.credits, idea?.creditType)
  const shown = facts.filter(showableFact)
  return { credits, facts: shown, hiddenFacts: facts.length - shown.length }
}
