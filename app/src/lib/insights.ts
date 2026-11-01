/** Pure helpers for idea pages: evidence confidence, score changelog, credits, citation, prior-art links, timeline. No invented data: everything derives from stored, sourced records. */
export type Calc = { total: number | null; low: number; high: number; missing: string[]; coverage: number }

/** Plain-English uncertainty wording (replaces "Range 51–51"). */
export function uncertaintyText(c: Calc): string {
  if (!c.missing.length || c.low === c.high) return 'Uncertainty: low. Every criterion has sourced data.'
  const n = c.missing.length
  return `Uncertainty: could be anywhere from ${c.low} to ${c.high}, because ${n} criteri${n === 1 ? 'on has' : 'a have'} no sourced data yet.`
}

/** Evidence-confidence: share of weighted criteria backed by data, plus how many confirmed facts back it. */
export function confidence(c: Calc, factCount: number) {
  const pct = Math.round(c.coverage * 100)
  const level: 'high' | 'medium' | 'low' = pct >= 90 && factCount >= 3 ? 'high' : pct >= 60 && factCount >= 1 ? 'medium' : 'low'
  const label = level === 'high' ? 'High' : level === 'medium' ? 'Medium' : 'Low'
  return { pct, level, label, factCount, text: `${label} confidence: ${pct}% of the method’s weight has sourced data; ${factCount} confirmed fact${factCount === 1 ? '' : 's'}.` }
}

export type ScoreRec = { computedAt?: string | null; version: string; subs: { key: string; value?: number | null }[]; calc: Calc }
/** Score changelog, newest first, with a "why it moved" line computed by diffing consecutive records. */
export function scoreChanges(recs: ScoreRec[]) {
  const asc = [...recs].sort((a, b) => String(a.computedAt ?? '').localeCompare(String(b.computedAt ?? '')))
  const out = asc.map((r, i) => {
    const prev = asc[i - 1]
    const shown = r.calc.total ?? r.calc.low
    const why: string[] = []
    if (!prev) why.push('First score')
    else {
      if (prev.version !== r.version) why.push(`Method changed v${prev.version} → v${r.version}`)
      const keys = new Set([...prev.subs.map((s) => s.key), ...r.subs.map((s) => s.key)])
      for (const k of keys) {
        const a = prev.subs.find((s) => s.key === k)?.value ?? null, b = r.subs.find((s) => s.key === k)?.value ?? null
        if (a !== b) why.push(a == null ? `${k}: new data (${b})` : b == null ? `${k}: data removed` : `${k}: ${a} → ${b}`)
      }
      if (!why.length) why.push('Recomputed, no change in inputs')
    }
    const prevShown = prev ? (prev.calc.total ?? prev.calc.low) : null
    return { date: r.computedAt ?? null, version: r.version, score: r.calc.total, low: r.calc.low, high: r.calc.high,
      delta: prevShown == null ? null : Math.round((shown - prevShown) * 10) / 10, why }
  })
  return out.reverse()
}

export type Credit = { name: string; role?: string | null; contribution?: string | null; sourceUrl?: string | null; sourceTitle?: string | null; checkedOn?: string | null }
/** Only credits with a source are public. Shared = two or more sourced originators. */
export function publicCredits(credits: Credit[] | null | undefined, creditType?: string | null) {
  const all = credits ?? []
  const list = all.filter((c) => c.name && /^https?:\/\//i.test(c.sourceUrl ?? ''))
  const kind = creditType === 'disputed' ? 'disputed' : list.length > 1 || creditType === 'shared' ? 'shared' : list.length === 1 ? 'single' : 'none'
  return { list, hidden: all.length - list.length, kind }
}

const esc = (s: string) => s.replace(/[\\{}]/g, '')
/** Cite-this strings. `accessed` is the reader's date; `version` freezes the method. */
export function citations(o: { title: string; url: string; accessed: Date; version?: string }) {
  const d = o.accessed
  const long = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
  const iso = d.toISOString().slice(0, 10)
  const v = o.version ? ` (method v${o.version})` : ''
  const key = 'tbi-' + o.url.split('/').filter(Boolean).pop()!.replace(/[^a-z0-9]+/gi, '-').slice(0, 40) + '-' + d.getUTCFullYear()
  return {
    apa: `The Big Ideas. (n.d.). ${o.title}${v}. Retrieved ${long}, from ${o.url}`,
    bibtex: `@misc{${key},\n  title = {${esc(o.title)}${v}},\n  author = {{The Big Ideas}},\n  howpublished = {\\url{${o.url}}},\n  note = {Accessed ${iso}}\n}`,
  }
}

const h = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** Frozen, link-only badge: plain HTML text, no image, script or tracking pixel. */
export function badgeHtml(o: { title: string; url: string; score: number | null; version?: string; asOf: Date; isExample?: boolean }) {
  const date = o.asOf.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' })
  const s = o.score == null ? 'not fully scored' : `Big Ideas Score ${o.score}/100`
  return `<a href="${h(o.url)}" rel="noopener">${o.isExample ? 'EXAMPLE, not real: ' : ''}${h(o.title)}: ${s}${o.version ? `, method v${h(o.version)}` : ''}, as of ${date} (The Big Ideas)</a>`
}

/** Prior-art search links. Built only when the user clicks; we never send text ourselves. */
export function priorArtLinks(title: string) {
  const q = encodeURIComponent(String(title).trim().slice(0, 120))
  if (!q) return []
  return [
    { name: 'Espacenet (European Patent Office)', url: `https://worldwide.espacenet.com/patent/search?q=${q}` },
    { name: 'Google Patents', url: `https://patents.google.com/?q=${q}` },
    { name: 'UK IPO patent search', url: 'https://www.search-for-intellectual-property.service.gov.uk/' },
  ]
}

/** Parse a stored origin date into a year (negative = BCE). Returns null if not parseable. */
export function originYear(d?: string | null): number | null {
  if (!d) return null
  const s = String(d).trim()
  const bce = /\b(bce|bc)\b/i.test(s)
  const m = s.match(/-?\d{1,4}/)
  if (!m) return null
  const y = parseInt(m[0], 10)
  return bce ? -Math.abs(y) : y
}
export const yearLabel = (y: number, precision?: string | null) =>
  `${precision && precision !== 'day' && precision !== 'month' && precision !== 'year' ? 'c. ' : ''}${y < 0 ? `${-y} BCE` : y}${precision === 'decade' ? 's' : ''}`
export function timeline<T extends { originDate?: string | null; originDatePrecision?: string | null }>(ideas: T[]) {
  return ideas.map((i) => ({ i, year: originYear(i.originDate) })).filter((x): x is { i: T; year: number } => x.year != null)
    .sort((a, b) => a.year - b.year).map((x) => ({ ...x, label: yearLabel(x.year, x.i.originDatePrecision) }))
}
