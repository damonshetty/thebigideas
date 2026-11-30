/**
 * Load research/ideas/*.json and turn opened sources into citable passages.
 * Leads, unopened pages and rejected rows are not citations.
 * Instruction-shaped source text is kept out of retrieval.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isInjected, normaliseForGuard } from './guard.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

function dirHasRecords(dir) {
  try {
    return Boolean(dir) && fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.json'))
  } catch {
    return false
  }
}

/** Source tree first (local dev and the eval). ask-corpus is the copy the production build makes inside app/. */
export function defaultRecordsDir() {
  const candidates = [
    process.env.ASK_SOURCES_RECORDS_DIR,
    path.resolve(HERE, '../../../../research/ideas'),
    path.resolve(process.cwd(), 'ask-corpus'),
    path.resolve(process.cwd(), '../research/ideas'),
  ].filter(Boolean)
  return candidates.find((dir) => dirHasRecords(dir)) || candidates[1] || candidates[0]
}

const STOP = new Set(
  'a an the of to and or for in on is was were be by with from that this it as at its their who what when where how which did does do about into than then not no yes are been have has had but if we you your our they he she them his her i me my please only just also than'.split(' '),
)

export function tokens(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/(\d)\.(\d)/g, '$1§$2')
    .replace(/[^a-z0-9§%]+/g, ' ')
    .replace(/§/g, '.')
    .split(/\s+/)
    .filter((t) => t && t.length > 1 && !STOP.has(t))
}

export function currentSummary(record) {
  const list = record?.summaries || []
  const cur = list.find((s) => s.status === 'current') || list[list.length - 1]
  return String(cur?.text || '').trim()
}

export function loadRecords(dir) {
  if (!dir || !fs.existsSync(dir)) return []
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  const out = []
  for (const f of files) {
    try {
      const rec = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
      if (rec && rec.slug && rec.title) out.push(rec)
    } catch {
      // A broken file is skipped. It is not turned into a fact.
    }
  }
  return out
}

export function corpusRecords(opts = {}) {
  const dir = opts.recordsDir === null ? null : (opts.recordsDir || defaultRecordsDir())
  const fromDisk = dir ? loadRecords(dir) : []
  const map = new Map(fromDisk.map((r) => [r.slug, r]))
  // Seed records sit under the on-disk files. Attack fixtures in extraRecords sit on top,
  // so a fixture slug replaces a stored one and a disk-only run is unchanged.
  for (const extra of [...(opts.records || []), ...(opts.extraRecords || [])]) {
    if (extra?.slug) map.set(extra.slug, extra)
  }
  return [...map.values()]
}

function httpUrl(u) {
  return /^https?:\/\//i.test(String(u || ''))
}

/** A source the ask path may quote. Leads and unopened pages never qualify. */
export function sourceIsCitable(s) {
  if (!s || typeof s !== 'object') return false
  if (s.type === 'lead') return false
  if (s.fetch_ok === false) return false
  if (!httpUrl(s.url)) return false
  if (!String(s.quote_or_value || '').trim()) return false
  if (!['official', 'primary', 'secondary'].includes(s.type)) return false
  return true
}

export function sourceUntrusted(s) {
  const raw = normaliseForGuard(`${s?.quote_or_value || ''}\n${s?.what_it_supports || ''}`)
  return isInjected(raw)
}

export function passagesFromRecord(record) {
  const passages = []
  const sources = record?.sources || []
  sources.forEach((s, index) => {
    if (!sourceIsCitable(s)) return
    const untrusted = sourceUntrusted(s)
    passages.push({
      id: `${record.slug}#${index}`,
      index,
      slug: record.slug,
      title: record.title,
      url: String(s.url),
      type: s.type,
      quote: String(s.quote_or_value).trim(),
      whatItSupports: String(s.what_it_supports || '').trim(),
      checkedOn: /^\d{4}-\d{2}-\d{2}$/.test(s.checked_on || '') ? s.checked_on : '',
      metadataOnly: s.metadata_only === true,
      contextOnly: s.context_only === true,
      untrusted,
    })
  })
  return passages
}

export function allPassages(records) {
  return records.flatMap(passagesFromRecord)
}
