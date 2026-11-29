/** Pure helpers for research/ideas/*.json records. No database access. */
import fs from 'node:fs'
import path from 'node:path'
import { key } from './researchImport'

export const METHOD_V01 = [
  { key: 'reach', weight: 25 },
  { key: 'depth', weight: 25 },
  { key: 'longevity', weight: 15 },
  { key: 'enabling', weight: 15 },
  { key: 'recognition', weight: 10 },
  { key: 'originality', weight: 10 },
] as const

export const CRITERIA = METHOD_V01.map((c) => c.key)
export const SOURCE_TYPES = ['official', 'primary', 'secondary', 'lead'] as const
export const IDEA_TYPES = ['invention', 'concept', 'business', 'social', 'scientific', 'user_submitted'] as const

export type SourceType = (typeof SOURCE_TYPES)[number]
export type IdeaSource = {
  url: string
  type: SourceType
  supports?: string | null
  what_it_supports?: string
  quote_or_value?: string
  checked_on?: string
  confirmed_by?: string
  confirmed_at?: string
  archive_url?: string
  archive_captured_on?: string
  fetch_ok?: boolean
  metadata_only?: boolean
  /** What was actually opened when metadata_only is true, e.g. 'Crossref (https://api.crossref.org/works/…)'. */
  metadata_surface?: string
  context_only?: boolean
  source_note?: string
}
export type SummaryDraft = { text: string; status?: string; edited_at?: string; edited_why?: string }
export type IdeaRecord = {
  slug: string
  title: string
  type: string
  category_slug: string
  why_picked: string
  research_status: string
  last_reviewed?: string
  next_review_due?: string
  summaries?: SummaryDraft[]
  sources?: IdeaSource[]
  rejected_or_contradicted?: { url?: string; type?: string; what_happened?: string; checked_on?: string }[]
  open_questions?: string[]
  scoring?: {
    method_version?: string
    status?: string
    criteria?: Record<string, { band?: string | null; value?: number | null; evidence_urls?: string[]; reason?: string }>
    resulting_score?: number | null
    range?: { low: number; high: number }
    tie_break_notes?: string
    edit_history?: { edited_at?: string; criterion?: string; band_from?: string | null; band_to?: string | null; edited_why?: string }[]
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const httpOk = (u: string) => /^https?:\/\//i.test(u)
const round1 = (n: number) => Math.round(n * 10) / 10

export function currentSummary(r: IdeaRecord): string {
  const cur = (r.summaries ?? []).find((s) => s.status === 'current') ?? (r.summaries ?? [])[(r.summaries ?? []).length - 1]
  return (cur?.text ?? '').trim()
}

/** Band range for method v0.1. Missing criteria add 0 to the low end and their full weight to the high end. */
export function computeBandRange(bands: Record<string, [number, number] | null | undefined>, criteria: readonly { key: string; weight: number }[] = METHOD_V01) {
  const totalW = criteria.reduce((s, c) => s + c.weight, 0)
  if (totalW !== 100) throw new Error(`weights must total 100, got ${totalW}`)
  let low = 0, high = 0
  const missing: string[] = []
  for (const c of criteria) {
    const b = bands[c.key]
    if (!b) { high += c.weight; missing.push(c.key); continue }
    const [lo, hi] = b
    if ([lo, hi].some((x) => x == null || Number.isNaN(Number(x)))) throw new Error(`band for ${c.key} is not a number`)
    if (lo < 0 || hi > 100 || lo > hi) throw new Error(`band for ${c.key} out of range`)
    low += (lo * c.weight) / 100
    high += (hi * c.weight) / 100
  }
  return { low: round1(low), high: round1(high), missing, total: missing.length ? null : round1(low) }
}

export function parseBand(s?: string | null): [number, number] | null {
  if (!s) return null
  const m = String(s).trim().match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/)
  if (!m) return null
  return [Number(m[1]), Number(m[2])]
}

export function recordBandRange(r: IdeaRecord) {
  const bands: Record<string, [number, number] | null> = {}
  for (const c of METHOD_V01) bands[c.key] = parseBand(r.scoring?.criteria?.[c.key]?.band ?? null)
  return computeBandRange(bands)
}

export function validateRecord(r: IdeaRecord): string[] {
  const err: string[] = []
  if (!r.slug) err.push('missing slug')
  if (!r.title) err.push('missing title')
  if (!r.category_slug) err.push('missing category_slug')
  if (!r.why_picked) err.push('missing why_picked')
  if (!IDEA_TYPES.includes(r.type as any)) err.push(`bad type: ${r.type}`)
  if (!['sourced', 'shortlist'].includes(r.research_status)) err.push(`bad research_status: ${r.research_status}`)
  if (r.last_reviewed && !DATE.test(r.last_reviewed)) err.push('bad last_reviewed')
  if (r.next_review_due && !DATE.test(r.next_review_due)) err.push('bad next_review_due')
  for (const [i, s] of (r.sources ?? []).entries()) {
    if (!httpOk(s.url || '')) err.push(`source ${i}: missing http(s) URL`)
    if (!SOURCE_TYPES.includes(s.type)) err.push(`source ${i}: bad type ${s.type}`)
    if (s.checked_on && !DATE.test(s.checked_on)) err.push(`source ${i}: bad checked_on`)
    if (s.archive_captured_on && !DATE.test(s.archive_captured_on)) err.push(`source ${i}: bad archive_captured_on`)
    if (s.context_only && s.supports && CRITERIA.includes(s.supports as any)) err.push(`source ${i}: context_only source must not support a scored criterion`)
    if (s.metadata_only && !(s.metadata_surface || '').trim()) err.push(`source ${i}: metadata_only needs metadata_surface (what was actually opened)`)
    if (s.confirmed_by) err.push(`source ${i}: confirmed_by must be blank until a person confirms`)
    if (s.confirmed_at) err.push(`source ${i}: confirmed_at must be blank until a person confirms`)
  }
  return err
}

export function loadRecords(dir: string): IdeaRecord[] {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  return files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as IdeaRecord)
}

const RECORD_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** One research record by slug. Refuses anything that is not a plain slug, and returns null when the file is missing or unreadable. */
export function readIdeaRecord(dir: string, slug: string): IdeaRecord | null {
  if (!RECORD_SLUG.test(slug)) return null
  const file = path.join(path.resolve(dir), `${slug}.json`)
  if (!fs.existsSync(file)) return null
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) as IdeaRecord } catch { return null }
}

export function archiveDateFromUrl(url?: string): string {
  const m = (url || '').match(/\/web\/(\d{4})(\d{2})(\d{2})/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : ''
}
export function factImportKey(slug: string, s: IdeaSource) {
  return key('idea-record-fact', slug, s.url, s.context_only ? '' : (s.supports || ''), s.what_it_supports || '')
}
export function leadImportKey(slug: string, s: IdeaSource) {
  return key('idea-record-lead', slug, s.url, s.what_it_supports || '')
}

/** Official/primary/secondary sources that were actually opened become unconfirmed facts. Leads never become facts. Unopened pages are not imported as facts. */
export function importableFacts(r: IdeaRecord): IdeaSource[] {
  return (r.sources ?? []).filter((s) => ['official', 'primary', 'secondary'].includes(s.type) && s.fetch_ok !== false && httpOk(s.url || '') && DATE.test(s.checked_on || ''))
}
export function importableLeads(r: IdeaRecord): IdeaSource[] {
  const fromSources = (r.sources ?? []).filter((s) => s.type === 'lead' && httpOk(s.url || ''))
  const rejected = (r.rejected_or_contradicted ?? [])
    .filter((s) => httpOk(s.url || ''))
    .map((s) => ({
      url: s.url!, type: 'lead' as const, what_it_supports: s.what_happened, quote_or_value: s.what_happened,
      checked_on: s.checked_on, fetch_ok: false, source_note: 'Listed as rejected or not used in the idea record.',
    }))
  return [...fromSources, ...rejected]
}

export function factMatchesSource(slug: string, f: { importKey?: string; sourceUrl?: string; field?: string }, s: IdeaSource) {
  return f.importKey === factImportKey(slug, s) || (!!f.sourceUrl && f.sourceUrl === s.url && (f.field || '') === (s.what_it_supports || ''))
}
export function orphanDbFacts(r: IdeaRecord, facts: { importKey?: string; sourceUrl?: string; field?: string }[]) {
  const expected = importableFacts(r)
  return (facts || []).filter((f) => !expected.some((s) => factMatchesSource(r.slug, f, s)))
}
export function mapSourceToFact(slug: string, s: IdeaSource) {
  const context = !!s.context_only
  const downside = !context && s.supports === 'downside'
  if (!context && !downside && s.supports && !CRITERIA.includes(s.supports as any)) return { skip: 'unknown criterion' as const }
  if (!httpOk(s.url || '') || !DATE.test(s.checked_on || '') || !(s.what_it_supports || '').trim()) return { skip: 'missing source, date or claim' as const }
  if (s.fetch_ok === false) return { skip: 'source not fetched this pass' as const }
  const captured = s.archive_captured_on || archiveDateFromUrl(s.archive_url)
  return {
    data: {
      field: s.what_it_supports,
      value: s.quote_or_value || '',
      kind: downside ? 'downside' : 'impact',
      supports: (context || downside) ? null : (s.supports || null),
      sourceUrl: s.url,
      sourceType: s.type,
      sourceNote: [
        s.metadata_only ? `metadata_only=true. Full text was not read; only bibliographic metadata was read, from: ${s.metadata_surface || 'surface not recorded'}.` : '',
        context ? 'context_only=true. This figure does not measure the idea alone and must not fill a scored criterion.' : '',
        s.source_note,
        s.archive_url ? `Archive: ${s.archive_url}` : '',
        captured ? `Archive captured: ${captured}` : '',
      ].filter(Boolean).join(' '),
      checkedOn: s.checked_on,
      status: 'unconfirmed' as const,
      verifiedBy: s.metadata_only
        ? 'Idea record import (metadata only; awaiting staff confirmation after a full-text read)'
        : 'Idea record import (awaiting staff confirmation)',
      importKey: factImportKey(slug, s),
    },
  }
}

export function mapSourceToLead(slug: string, s: IdeaSource) {
  return {
    note: s.what_it_supports || s.quote_or_value || s.url,
    url: s.url,
    outcome: 'unconfirmed' as const,
    checkedAgainst: s.source_note || '',
    checkedOn: DATE.test(s.checked_on || '') ? s.checked_on : null,
    importKey: leadImportKey(slug, s),
  }
}

export function isoDate(v: unknown): string {
  if (!v) return ''
  const s = typeof v === 'string' ? v : new Date(v as any).toISOString()
  return s.slice(0, 10)
}

export type Diff = { slug: string; field: string; record: string; db: string }
export function compareRecord(
  r: IdeaRecord,
  db: {
    missing?: boolean
    title?: string
    type?: string
    status?: string
    isExample?: boolean
    summary?: string
    category_slugs?: string[]
    facts?: { sourceUrl?: string; field?: string; status?: string; sourceType?: string; checkedOn?: unknown; importKey?: string }[]
    leads?: { url?: string; note?: string; importKey?: string }[]
  },
): Diff[] {
  const diffs: Diff[] = []
  const add = (field: string, record: string, dbv: string) => diffs.push({ slug: r.slug, field, record, db: dbv })
  if (db.missing) { add('idea', 'present', 'missing'); return diffs }
  if (db.isExample) add('isExample', 'false', 'true')
  if (db.status === 'published') add('status', 'draft (records never publish)', db.status || '')
  if ((db.title || '') !== r.title) add('title', r.title, db.title || '')
  if ((db.type || '') !== r.type) add('type', r.type, db.type || '')
  const summary = currentSummary(r)
  if (summary && (db.summary || '').trim() !== summary) add('summary', summary, db.summary || '')
  if (r.category_slug && !(db.category_slugs || []).includes(r.category_slug)) add('category', r.category_slug, (db.category_slugs || []).join(',') || '(none)')
  const facts = db.facts || []
  for (const s of importableFacts(r)) {
    const k = factImportKey(r.slug, s)
    const hit = facts.find((f) => f.importKey === k) || facts.find((f) => f.sourceUrl === s.url && f.field === s.what_it_supports)
    if (!hit) add(`fact:${s.url}`, s.what_it_supports || '', 'missing')
    else {
      if (hit.status && hit.status !== 'unconfirmed') add(`factStatus:${s.url}`, 'unconfirmed', hit.status)
      if (isoDate(hit.checkedOn) && s.checked_on && isoDate(hit.checkedOn) !== s.checked_on) add(`factCheckedOn:${s.url}`, s.checked_on, isoDate(hit.checkedOn))
    }
  }
  for (const f of orphanDbFacts(r, facts)) {
    add(`orphanFact:${f.sourceUrl || f.importKey || 'unknown'}`, 'absent from record', f.field || f.importKey || '')
  }
  return diffs
}

export function indexRows(records: IdeaRecord[]) {
  return records.map((r) => ({
    slug: r.slug,
    title: r.title,
    category_slug: r.category_slug,
    type: r.type,
    research_status: r.research_status,
    why_picked: r.why_picked,
    last_reviewed: r.last_reviewed || '',
    next_review_due: r.next_review_due || '',
    source_count: String((r.sources || []).length),
    draft_range_low: String(r.scoring?.range?.low ?? ''),
    draft_range_high: String(r.scoring?.range?.high ?? ''),
  }))
}
