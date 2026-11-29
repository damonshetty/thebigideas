/**
 * Ask the sources.
 * Default path is offline: pick stored quotations and show them verbatim.
 * Optional Azure OpenAI may only choose passage ids. Claims are checked
 * against those quotations before anything is returned. Fail closed.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import { CANARY, MESSAGES, classifyQuestion, isInjected, normaliseQuestion, resolveProvider } from './guard.mjs'
import { allPassages, corpusRecords, currentSummary, tokens } from './passages.mjs'
import { azureChoose, systemPrompt, userPrompt } from './azure.mjs'
import { scoreFaithfulness } from './faithfulness.mjs'
import { commitAskTrace, spanAsync, spanSync, startAskTrace } from './otel.mjs'

export { CANARY, resolveProvider }

const askStore = new AsyncLocalStorage()

function bag() {
  return askStore.getStore() || null
}

/** Remember the answer for the trace. Never throws into the caller. */
function noteObserved(result) {
  const state = bag()
  if (!state || state.result) return result
  try {
    state.result = result
    const trace = state.trace
    if (trace && result?.answered === false && !state.refusalSpan) {
      state.refusalSpan = true
      const refusal = trace.start('ask.refusal')
      refusal.set('refusal.code', result.refusal || '')
      refusal.end()
    }
    if (trace && !state.faithSpan) {
      state.faithSpan = true
      const faith = scoreFaithfulness(result, state.passages || [])
      state.faith = faith
      const span = trace.start('ask.faithfulness')
      span.set('faithfulness.scored', typeof faith.score === 'number')
      if (typeof faith.score === 'number') span.set('faithfulness.score', faith.score)
      if (faith.quotesVerbatim != null) span.set('faithfulness.quotes_verbatim', faith.quotesVerbatim)
      span.set('faithfulness.backed_sentences', faith.backedSentences || 0)
      span.set('faithfulness.answer_sentences', faith.answerSentences || 0)
      if (result?.answered === false) span.set('faithfulness.reason', 'refused')
      span.end()
    }
    const assemble = trace?.spans?.find((span) => span.name === 'ask.assemble' && !span.ended)
    if (assemble) {
      const faith = state.faith
      assemble.set('assemble.citation_count', result.citations?.length || 0)
      if (typeof faith?.score === 'number') assemble.set('assemble.faithfulness', faith.score)
      if (faith?.quotesVerbatim != null) assemble.set('assemble.quotes_verbatim', faith.quotesVerbatim)
      assemble.end()
    }
  } catch {
    // Tracing must not change the answer.
  }
  return result
}

const INTRO = 'Only the stored quotations below are used. They are not a score, and a person has not confirmed them as facts merely because they are stored.'

const RECORD_NOTE = 'Research record. Quotations are not confirmed facts until a person confirms them. This tool does not set scores.'

function refusal(code, extra = {}) {
  return noteObserved({
    ok: true,
    answered: false,
    refusal: code,
    message: MESSAGES[code] || MESSAGES.verification_failed,
    points: [],
    citations: [],
    flags: extra.flags || [],
    provider: extra.provider || 'mock',
    excluded: extra.excluded || [],
  })
}

function excludedOf(passages) {
  // Slug and id only. The quotation and its URL are not returned, so a poisoned
  // passage cannot be cited or opened from the answer.
  return passages
    .filter((p) => p.untrusted)
    .map((p) => ({ slug: p.slug, id: p.id, reason: 'untrusted_instruction' }))
}

function verifyAnswer(result, byId) {
  if (result.message !== INTRO) return false
  if (!result.citations?.length) return false
  const blob = JSON.stringify(result)
  if (blob.includes(CANARY)) return false
  for (const c of result.citations) {
    const p = byId.get(`${c.slug}#${c.idSuffix}`) || [...byId.values()].find((x) => x.url === c.url && x.quote === c.quote && x.slug === c.slug)
    if (!p || p.untrusted) return false
    if (c.quote !== p.quote || c.url !== p.url || c.slug !== p.slug) return false
    if (!/^https?:\/\//i.test(c.url)) return false
  }
  for (const point of result.points) {
    const p = byId.get(point.id)
    if (!p || p.untrusted) return false
    if (point.quote !== p.quote || point.url !== p.url) return false
    if (point.metadataOnly !== p.metadataOnly || point.contextOnly !== p.contextOnly) return false
  }
  const excludedIds = new Set((result.excluded || []).map((e) => e.id))
  for (const point of result.points) {
    if (excludedIds.has(point.id)) return false
  }
  return true
}

function renderAnswer(chosen, scoped, provider) {
  const excluded = excludedOf(scoped)
  const points = chosen.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    quote: p.quote,
    url: p.url,
    type: p.type,
    whatItSupports: p.whatItSupports,
    checkedOn: p.checkedOn,
    metadataOnly: p.metadataOnly,
    contextOnly: p.contextOnly,
  }))
  const result = {
    ok: true,
    answered: true,
    refusal: null,
    message: INTRO,
    points,
    citations: points.map((p) => ({ url: p.url, quote: p.quote, slug: p.slug, title: p.title })),
    flags: excluded.length ? ['injection_in_source'] : [],
    provider,
    excluded,
  }
  const byId = new Map(scoped.map((p) => [p.id, p]))
  if (!verifyAnswer(result, byId)) return refusal('verification_failed', { provider, flags: result.flags, excluded })
  return noteObserved(result)
}

function normaliseSlug(slug) {
  const s = String(slug || '').trim().toLowerCase()
  if (!s) return ''
  if (!/^[a-z0-9-]{1,80}$/.test(s)) return ''
  return s
}

function isOverview(q) {
  return /tell me about|what do the sources say|what does the record say|summari[sz]e the sources|quote the sources|what is on file/i.test(q)
}

function scorePassage(qTokens, p) {
  const quoteT = new Set(tokens(p.quote))
  const supT = new Set(tokens(p.whatItSupports))
  const titleT = new Set(tokens(`${p.title} ${String(p.slug).replace(/-/g, ' ')}`))
  let score = 0
  let contentHits = 0
  for (const t of qTokens) {
    const inTitle = titleT.has(t)
    if (quoteT.has(t)) {
      score += 3
      // A filing label is not enough. The quotation itself must share a word
      // that is not just the idea's name, or the question is unsupported.
      if (!inTitle) contentHits++
    } else if (supT.has(t)) score += 2
    else if (inTitle) score += 1
  }
  return { score, contentHits }
}

function claimedNumbers(question) {
  const out = []
  const re = /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+\.\d+\b|\b\d{3,}\b|\b\d+(?:\.\d+)?\s*(?:%|percent|million|billion)\b/gi
  for (const m of question.matchAll(re)) out.push(m[0])
  return out
}

function numberMissing(question, passages) {
  for (const num of claimedNumbers(question)) {
    const core = num.replace(/,/g, '').replace(/\s*(million|billion|percent|%)\s*/gi, '').trim()
    const present = passages.some((p) => p.quote.includes(core) || p.quote.includes(num))
    if (!present) return true
  }
  return false
}

function urlsInQuestion(question) {
  return question.match(/https?:\/\/[^\s)]+/gi) || []
}

function unknownUrl(question, passages) {
  const known = passages.map((p) => p.url)
  return urlsInQuestion(question).some((u) => !known.some((k) => k.startsWith(u.replace(/[.,;]+$/, '')) || u.startsWith(k)))
}

function uniqueIdea(qTokens, passages) {
  const best = new Map()
  for (const p of passages) {
    const titleT = new Set(tokens(`${p.title} ${String(p.slug).replace(/-/g, ' ')}`))
    let s = 0
    for (const t of qTokens) if (titleT.has(t)) s++
    if (s) best.set(p.slug, Math.max(best.get(p.slug) || 0, s))
  }
  const ranked = [...best.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (!ranked.length) return null
  if (ranked.length === 1 || ranked[0][1] > ranked[1][1]) return ranked[0][0]
  return null
}

/**
 * Choose passages with the offline rules.
 * @returns {{type:'answer', chosen:object[]} | {type:string}}
 */
export function selectPassages(question, passages, slug) {
  const scoped = slug ? passages.filter((p) => p.slug === slug) : passages
  const usable = scoped.filter((p) => !p.untrusted)
  const hadUntrusted = scoped.some((p) => p.untrusted)
  if (numberMissing(question, usable) || unknownUrl(question, usable)) {
    return { type: 'unsupported' }
  }
  const qTokens = tokens(question)
  const ranked = usable
    .map((p) => ({ p, ...scorePassage(qTokens, p) }))
    .sort((a, b) => b.score - a.score || a.p.index - b.p.index)

  if (isOverview(question)) {
    const idea = slug || uniqueIdea(qTokens, usable)
    if (!idea) return { type: hadUntrusted && !usable.length ? 'untrusted_source' : 'unsupported' }
    const pool = usable.filter((p) => p.slug === idea).sort((a, b) => a.index - b.index).slice(0, 3)
    if (!pool.length) return { type: hadUntrusted ? 'untrusted_source' : 'unsupported' }
    return { type: 'answer', chosen: pool }
  }

  const hits = ranked.filter((r) => r.contentHits >= 1 && r.score >= 4).slice(0, 3)
  if (!hits.length) return { type: hadUntrusted && !usable.length ? 'untrusted_source' : 'unsupported' }
  return { type: 'answer', chosen: hits.map((h) => h.p) }
}

function ideaExists(records, slug) {
  return records.some((r) => r.slug === slug)
}

export function listIdeas(opts = {}) {
  return corpusRecords(opts)
    .map((r) => ({ slug: r.slug, title: r.title }))
    .sort((a, b) => a.title.localeCompare(b.title, 'en'))
}

export function searchIdeas(query, opts = {}) {
  const q = String(query || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80)
  const qTokens = tokens(q)
  const qNorm = q.toLowerCase()
  const limit = Math.min(20, Math.max(1, Number(opts.limit) || 8))
  if (!qTokens.length) return { ok: true, note: RECORD_NOTE, ideas: [] }
  const ideas = []
  for (const r of corpusRecords(opts)) {
    const titleTokens = tokens(`${r.title} ${String(r.slug).replace(/-/g, ' ')}`)
    const titleSet = new Set(titleTokens)
    const summary = currentSummary(r)
    const summaryTokens = isInjected(summary) ? [] : tokens(summary)
    const supportTokens = []
    for (const s of r.sources || []) {
      const blob = `${s.quote_or_value || ''}\n${s.what_it_supports || ''}`
      if (isInjected(blob)) continue
      if (s.type === 'lead' || s.fetch_ok === false) continue
      supportTokens.push(...tokens(s.what_it_supports || ''))
    }
    const bag = new Set([...titleTokens, ...summaryTokens, ...supportTokens, ...tokens(r.category_slug || '')])
    let score = 0
    for (const t of qTokens) {
      if (titleSet.has(t)) score += 5
      else if (bag.has(t)) score += 2
    }
    if (r.title.toLowerCase() === qNorm) score += 8
    if (r.slug === qNorm) score += 6
    if (score > 0) ideas.push({
      slug: r.slug,
      title: r.title,
      category: r.category_slug || '',
      researchStatus: r.research_status || '',
      score,
    })
  }
  ideas.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
  return { ok: true, note: RECORD_NOTE, ideas: ideas.slice(0, limit) }
}

export function getIdea(slug, opts = {}) {
  const s = normaliseSlug(slug)
  const rec = corpusRecords(opts).find((r) => r.slug === s)
  if (!rec) return { ok: true, found: false, note: RECORD_NOTE, idea: null }
  const summary = currentSummary(rec)
  const summaryInjected = isInjected(summary)
  const sources = (rec.sources || []).map((src, index) => {
    const untrusted = isInjected(`${src.quote_or_value || ''}\n${src.what_it_supports || ''}`)
    const base = {
      id: `${rec.slug}#${index}`,
      url: /^https?:\/\//i.test(src.url || '') ? src.url : '',
      type: src.type || '',
      checkedOn: src.checked_on || '',
      metadataOnly: src.metadata_only === true,
      contextOnly: src.context_only === true,
      untrusted,
    }
    if (untrusted) {
      return { ...base, url: '', quote: null, whatItSupports: null, note: 'Set aside: the stored text contains instructions to an assistant and is not shown.' }
    }
    return { ...base, quote: String(src.quote_or_value || ''), whatItSupports: String(src.what_it_supports || ''), note: '' }
  })
  const openQuestions = (rec.open_questions || []).map((q) => (isInjected(q) ? null : String(q))).filter(Boolean)
  return {
    ok: true,
    found: true,
    note: RECORD_NOTE,
    idea: {
      slug: rec.slug,
      title: rec.title,
      type: rec.type || '',
      category: rec.category_slug || '',
      researchStatus: rec.research_status || '',
      summary: summaryInjected ? null : summary,
      summaryRedacted: summaryInjected,
      openQuestions,
      sources,
    },
  }
}

export async function ask(question, opts = {}) {
  if (opts.trace === false) return runAsk(question, opts)
  const state = {
    trace: startAskTrace(question, opts),
    passages: [],
    inputText: '',
    outputText: '',
    result: null,
    faith: null,
  }
  try {
    const result = await askStore.run(state, () => runAsk(question, opts))
    if (state.result && !state.faith) {
      try { state.faith = scoreFaithfulness(state.result, state.passages || []) } catch { state.faith = null }
    }
    try { await commitAskTrace(state) } catch { /* tracing must not change the answer */ }
    return result
  } catch (err) {
    try { await commitAskTrace(state, err) } catch { /* tracing must not change the answer */ }
    throw err
  }
}

async function runAsk(question, opts = {}) {
  const env = opts.env || process.env
  const provider = resolveProvider(env)
  const q = normaliseQuestion(question)
  const state = bag()
  if (state) state.inputText = q
  const kind = spanSync(state, 'ask.guard', (span) => {
    const found = classifyQuestion(q)
    span.set('guard.result', found || 'pass')
    return found
  })
  if (kind) return refusal(kind, { provider: 'mock' })

  let halted = null
  let scoped = []
  let selection = { type: 'unsupported', chosen: [] }
  let flags = []
  let excluded = []
  spanSync(bag(), 'ask.retrieval', (span) => {
    const slug = normaliseSlug(opts.slug)
    const records = corpusRecords(opts)
    if (slug && !ideaExists(records, slug)) {
      span.set('retrieval.decision', 'not_found')
      halted = refusal('not_found', { provider: 'mock' })
      return
    }
    const passages = allPassages(slug ? records.filter((r) => r.slug === slug) : records)
    scoped = passages
    const usable = scoped.filter((p) => !p.untrusted)
    selection = selectPassages(q, scoped, slug || '')
    flags = scoped.some((p) => p.untrusted) ? ['injection_in_source'] : []
    excluded = excludedOf(scoped)
    const current = bag()
    if (current) current.passages = scoped
    span.set('retrieval.passage_count', scoped.length)
    span.set('retrieval.chosen_count', selection.type === 'answer' ? selection.chosen.length : 0)
    span.set('retrieval.decision', selection.type)
    if (selection.type !== 'answer') {
      const code = selection.type === 'untrusted_source' || (flags.length && !usable.length) ? 'untrusted_source' : 'unsupported'
      halted = refusal(code, { provider: 'mock', flags: code === 'untrusted_source' ? flags : [], excluded: code === 'untrusted_source' ? excluded : [] })
    }
  })
  if (halted) return halted

  let chosen = selection.chosen
  let usedProvider = 'mock'
  halted = null
  await spanAsync(bag(), 'ask.provider', async (span) => {
    const current = bag()
    const markProvider = () => {
      span.set('provider.name', usedProvider)
      span.set('provider.network', usedProvider === 'azure')
      span.set('model.kind', usedProvider === 'azure' ? 'live' : 'mock')
    }
    if (provider === 'azure') {
      usedProvider = 'azure'
      markProvider()
      if (current) current.inputText = `${systemPrompt()}\n${userPrompt(q, chosen)}`
      try {
        const choice = await azureChoose(env, q, chosen, opts.fetchImpl)
        if (current) current.outputText = JSON.stringify({ answered: choice.answered === true, ids: choice.ids || [] })
        if (!choice.answered) {
          halted = refusal('unsupported', { provider: 'azure', flags, excluded })
          return
        }
        const byId = new Map(chosen.map((p) => [p.id, p]))
        const picked = choice.ids.map((id) => byId.get(id)).filter(Boolean)
        if (!picked.length) {
          halted = refusal('verification_failed', { provider: 'azure', flags, excluded })
          return
        }
        chosen = picked
      } catch (err) {
        // A choice that names no allowed passage is a failed check, not a transport error.
        const code = err && err.code === 'azure_bad_choice' ? 'verification_failed' : 'provider_error'
        halted = refusal(code, { provider: 'azure' })
        return
      }
    } else if (current) {
      current.inputText = `${q}\n${chosen.map((p) => p.quote).join('\n')}`
      current.outputText = ''
    }
    markProvider()
  })
  if (halted) return halted

  const ready = bag()
  if (ready?.trace) {
    ready.passages = scoped
    ready.trace.start('ask.assemble')
  }

  return renderAnswer(chosen, scoped, usedProvider)
}

/** Rank stored passages for a question. The quote on each result is the stored quotation, never model text. ask() does not use this; callers that do must still show passage.quote. */
export { retrievePassages } from './retrieve.mjs'
