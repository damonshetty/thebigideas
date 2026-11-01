/** Teachers' pack cards: published ideas with confirmed, sourced facts only. Pure, tested. */
import { showableFact } from './whoInvented'
export type Card = { id: string; title: string; slug: string; summary?: string; isExample: boolean; facts: { field: string; value: string; unit?: string; sourceUrl: string; sourceTitle?: string; secondary: boolean }[] }
export function packCards(ideas: any[], facts: any[], maxFacts = 2): { cards: Card[]; mode: 'real' | 'example' | 'empty' } {
  const pub = ideas.filter((i) => i.status === 'published' && i.type !== 'user_submitted')
  const real = pub.filter((i) => !i.isExample), pool = real.length >= 2 ? real : pub.filter((i) => i.isExample)
  const mode = real.length >= 2 ? 'real' : pool.length >= 2 ? 'example' : 'empty'
  if (mode === 'empty') return { cards: [], mode }
  const cards = pool.map((i) => ({ id: String(i.id), title: i.title, slug: i.slug, summary: i.summary || undefined, isExample: !!i.isExample,
    facts: facts.filter((f) => String(f.idea?.id ?? f.idea) === String(i.id) && f.kind !== 'downside' && showableFact(f)).slice(0, maxFacts)
      .map((f) => ({ field: f.field, value: f.value, unit: f.unit || undefined, sourceUrl: f.sourceUrl, sourceTitle: f.sourceTitle || undefined, secondary: f.sourceType === 'secondary' })) }))
  return { cards: cards.slice(0, 12), mode }
}
