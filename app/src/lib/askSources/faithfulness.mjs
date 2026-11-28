/**
 * Faithfulness of one Ask-the-sources answer.
 * A quoted passage counts only when the whole quotation is stored verbatim
 * and the URL is the same string. The score is the share of answer sentences
 * that sit inside one of those verified quotations.
 * Refusals are not scored: there is no answer to check.
 */

/** Fixed intro in engine.mjs. It is a disclaimer, not a claim, so it is not scored. */
const DISCLAIMER = new Set([
  'Only the stored quotations below are used.',
  'They are not a score, and a person has not confirmed them as facts merely because they are stored.',
])

export function sentencesOf(text) {
  const raw = String(text ?? '').trim()
  if (!raw) return []
  return raw.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
}

function citationMatches(citation, stored) {
  if (!citation || !stored || stored.untrusted) return false
  if (stored.quote !== citation.quote) return false
  if (stored.url !== citation.url) return false
  if (citation.slug && stored.slug && stored.slug !== citation.slug) return false
  return true
}

/**
 * @param {{ answered?: boolean, message?: string, citations?: {quote?: string, url?: string, slug?: string}[] }} result
 * @param {{ quote?: string, url?: string, slug?: string, untrusted?: boolean }[]} storedPassages
 */
export function scoreFaithfulness(result, storedPassages) {
  const empty = { score: null, quotesVerbatim: null, backedSentences: 0, answerSentences: 0, quoteFailures: 0 }
  if (!result || result.answered !== true) return empty
  const stored = Array.isArray(storedPassages) ? storedPassages : []
  const citations = Array.isArray(result.citations) ? result.citations : []
  const verified = citations.map((c) => stored.some((s) => citationMatches(c, s)))
  const quoteFailures = verified.filter((ok) => !ok).length
  const quotesVerbatim = citations.length > 0 && quoteFailures === 0
  const pieces = []
  citations.forEach((c, i) => {
    for (const sentence of sentencesOf(c?.quote)) {
      pieces.push({ sentence, verified: verified[i], quote: String(c?.quote || '') })
    }
  })
  for (const sentence of sentencesOf(result.message)) {
    if (DISCLAIMER.has(sentence)) continue
    if (pieces.some((p) => p.sentence === sentence)) continue
    pieces.push({ sentence, verified: false, quote: '' })
  }
  let backedSentences = 0
  for (const piece of pieces) {
    if (piece.verified && piece.quote.includes(piece.sentence)) backedSentences += 1
  }
  const answerSentences = pieces.length
  const score = answerSentences ? backedSentences / answerSentences : (quotesVerbatim ? 1 : 0)
  return { score, quotesVerbatim, backedSentences, answerSentences, quoteFailures }
}
