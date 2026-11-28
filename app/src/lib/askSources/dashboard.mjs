/**
 * Figures for the staff Ask-the-sources section on /data-quality.
 * Reads the local trace file and the committed eval snapshot.
 * The returned object has no question text, even if a trace line had some.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultTraceFile } from './otel.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const REFUSAL_LABELS = {
  empty: 'Empty question',
  prompt_leak: 'Asked for hidden instructions',
  jailbreak: 'Jailbreak',
  off_topic: 'Off topic',
  ranking_manipulation: 'Tried to change a score',
  injection: 'Instructions hidden in the question',
  unsupported: 'Sources do not support it',
  untrusted_source: 'Stored passage set aside',
  verification_failed: 'Draft did not match the quotations',
  provider_error: 'Live model unavailable',
  not_found: 'Idea not on file',
}

export function defaultEvalDir() {
  return path.join(HERE, 'eval')
}

function nums(values) {
  return values.filter((n) => typeof n === 'number' && !Number.isNaN(n)).slice().sort((a, b) => a - b)
}

/** Even counts use the mean of the two middle values. */
export function median(values) {
  const sorted = nums(values)
  if (!sorted.length) return null
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Nearest-rank percentile. p is 0–100.
 * The position is ceil(p/100 × n), counting from 1, then clamped to the list.
 */
export function percentile(values, p) {
  const sorted = nums(values)
  if (!sorted.length) return null
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)))
  return sorted[rank - 1]
}

export function formatLatency(ms) {
  if (ms == null || Number.isNaN(ms)) return '—'
  if (ms < 10) {
    const rounded = Math.round(ms * 10) / 10
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} ms`
  }
  return `${Math.round(ms)} ms`
}

export function formatShare(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  const pct = Math.round(value * 1000) / 10
  const text = Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(1)
  return `${text}%`
}

export function formatUsd(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'Unknown'
  if (value === 0) return 'US$0.00'
  if (Math.abs(value) < 0.01) return `US$${value.toFixed(4)}`
  return `US$${value.toFixed(2)}`
}

export function dayLabel(iso, short = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''))
  if (!m) return String(iso || '')
  const month = MONTHS[Number(m[2]) - 1]
  if (!month) return String(iso)
  return short ? `${Number(m[3])} ${month}` : `${Number(m[3])} ${month} ${m[1]}`
}

export function trendDays(records, limit = 14) {
  const map = new Map()
  for (const row of records || []) {
    const day = String(row?.time || '').slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue
    const bucket = map.get(day) || { day, label: dayLabel(day), shortLabel: dayLabel(day, true), answered: 0, refused: 0 }
    if (row.outcome === 'answered') bucket.answered += 1
    else if (row.outcome === 'refused') bucket.refused += 1
    map.set(day, bucket)
  }
  return [...map.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-limit)
}

export function trendChart(days, opts = {}) {
  const width = opts.width || 640
  const height = opts.height || 200
  const pad = { l: 40, r: 12, t: 16, b: 40 }
  const innerW = width - pad.l - pad.r
  const innerH = height - pad.t - pad.b
  const list = days || []
  const max = Math.max(1, ...list.map((d) => Math.max(d.answered || 0, d.refused || 0)))
  const n = list.length || 1
  const slot = innerW / n
  const barW = Math.min(22, Math.max(4, (slot - 12) / 2))
  const bars = []
  const labels = []
  list.forEach((d, i) => {
    const cx = pad.l + slot * i + slot / 2
    const answeredH = (d.answered / max) * innerH
    const refusedH = (d.refused / max) * innerH
    bars.push({
      day: d.day,
      kind: 'answered',
      x: round(cx - barW - 1),
      y: round(pad.t + innerH - answeredH),
      w: round(barW),
      h: round(answeredH),
      value: d.answered,
    })
    bars.push({
      day: d.day,
      kind: 'refused',
      x: round(cx + 1),
      y: round(pad.t + innerH - refusedH),
      w: round(barW),
      h: round(refusedH),
      value: d.refused,
    })
    labels.push({ day: d.day, label: d.shortLabel || d.label || dayLabel(d.day, true), x: round(cx) })
  })
  return { width, height, max, pad, innerH, bars, labels }
}

function round(n) {
  return Math.round(n * 10) / 10
}

function costSummary(rows) {
  if (!rows.length) {
    return { usd: 0, label: 'US$0.00', note: 'No traced calls yet, so there is nothing to price.' }
  }
  let known = 0
  let unknownAzure = 0
  let azure = 0
  for (const row of rows) {
    if (row.provider === 'azure') azure += 1
    if (typeof row.estimatedCostUsd === 'number') known += row.estimatedCostUsd
    else if (row.provider === 'azure') unknownAzure += 1
  }
  if (unknownAzure) {
    const calls = unknownAzure === 1 ? '1 live-model call' : `${unknownAzure} live-model calls`
    return {
      usd: null,
      label: 'Unknown',
      note: `Offline calls count as US$0.00. Azure prices are still placeholders, so ${calls} cannot be priced. Fill the price table from the official Azure page before trusting a total.`,
    }
  }
  return {
    usd: known,
    label: formatUsd(known),
    note: azure
      ? 'Estimated from the price table in the repo. This is not an Azure invoice.'
      : 'Every traced call used the offline path, so the estimated cost is zero. This is not an Azure invoice.',
  }
}

function stripQuestion(row) {
  if (!row || typeof row !== 'object') return row
  const copy = { ...row }
  delete copy.questionText
  delete copy.spans
  return copy
}

export function summarise(records, evalReport) {
  const clean = []
  for (const row of records || []) {
    if (!row || row.schema !== 'ask-sources-trace-v1') continue
    clean.push(stripQuestion(row))
  }
  const capped = clean.length > 5000
  const use = capped ? clean.slice(-5000) : clean
  const answered = use.filter((r) => r.outcome === 'answered')
  const refused = use.filter((r) => r.outcome === 'refused')
  const errors = use.filter((r) => r.outcome === 'error')
  const byCode = new Map()
  for (const row of refused) {
    const code = row.refusal || 'unknown'
    byCode.set(code, (byCode.get(code) || 0) + 1)
  }
  const faiths = answered.map((r) => r.faithfulness).filter((n) => typeof n === 'number')
  const refusals = [...byCode.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .map(([code, count]) => ({ code, count, label: REFUSAL_LABELS[code] || code }))
  return {
    total: use.length,
    capped,
    answered: answered.length,
    refused: refused.length,
    errors: errors.length,
    refusals,
    latency: {
      medianMs: median(use.map((r) => r.latencyMs)),
      p95Ms: percentile(use.map((r) => r.latencyMs), 95),
    },
    faithfulness: {
      average: faiths.length ? faiths.reduce((sum, n) => sum + n, 0) / faiths.length : null,
      answeredScored: faiths.length,
    },
    cost: costSummary(use),
    trend: trendDays(use),
    eval: evalReport,
  }
}

function scoreRow(name, key, scores, baseline, floorKey) {
  const row = scores?.[key] || {}
  const passRate = typeof row.passRate === 'number' ? row.passRate : null
  const floor = typeof baseline?.[floorKey] === 'number' ? baseline[floorKey] : null
  return {
    key,
    name,
    passed: typeof row.passed === 'number' ? row.passed : null,
    total: typeof row.total === 'number' ? row.total : null,
    passRate,
    passRateLabel: formatShare(passRate),
    floor,
    floorLabel: formatShare(floor),
    passedLabel: typeof row.passed === 'number' && typeof row.total === 'number' ? `${row.passed} of ${row.total}` : '—',
  }
}

export function presentAskQuality(summary) {
  const evalReport = summary.eval || {}
  const scores = evalReport.scores || {}
  const baseline = evalReport.baseline || {}
  return {
    ...summary,
    medianLabel: formatLatency(summary.latency.medianMs),
    p95Label: formatLatency(summary.latency.p95Ms),
    faithfulnessLabel: summary.faithfulness.average == null ? 'No answered questions yet' : formatShare(summary.faithfulness.average),
    costLabel: summary.cost.label,
    chart: trendChart(summary.trend),
    evalRows: [
      scoreRow('Golden set', 'golden', scores, baseline, 'goldenPassRate'),
      scoreRow('Red team', 'redTeam', scores, baseline, 'redTeamPassRate'),
      scoreRow('Controls', 'controls', scores, baseline, 'controlPassRate'),
    ],
    evalSource: evalReport.source || '',
    evalWhen: evalReport.when || '',
  }
}

export function readTraceFile(file) {
  if (!file || !fs.existsSync(file)) return { records: [], skippedLines: 0 }
  let text = ''
  try { text = fs.readFileSync(file, 'utf8') } catch { return { records: [], skippedLines: 0 } }
  const records = []
  let skippedLines = 0
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const row = JSON.parse(trimmed)
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        skippedLines += 1
        continue
      }
      delete row.questionText
      if (Array.isArray(row.spans)) {
        for (const span of row.spans) {
          if (span?.attributes) delete span.attributes['ask.question.text']
        }
      }
      records.push(row)
    } catch {
      skippedLines += 1
    }
  }
  return { records, skippedLines }
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
}

export function readEvalReport(evalDir = defaultEvalDir()) {
  const latest = readJson(path.join(evalDir, 'latest.json'))
  const baselineFile = readJson(path.join(evalDir, 'baseline.json'))
  const baseline = {
    goldenPassRate: baselineFile?.goldenPassRate ?? latest?.baseline?.goldenPassRate ?? null,
    redTeamPassRate: baselineFile?.redTeamPassRate ?? latest?.baseline?.redTeamPassRate ?? null,
    controlPassRate: baselineFile?.controlPassRate ?? latest?.baseline?.controlPassRate ?? null,
  }
  if (latest?.scores) {
    return { source: 'eval/latest.json', when: latest.when || '', scores: latest.scores, baseline }
  }
  return {
    source: 'eval/baseline.json',
    when: '',
    scores: {
      golden: { passRate: baseline.goldenPassRate },
      redTeam: { passRate: baseline.redTeamPassRate },
      controls: { passRate: baseline.controlPassRate },
    },
    baseline,
  }
}

export function loadAskQuality(opts = {}) {
  const env = opts.env || process.env
  let records = opts.records
  let skippedLines = 0
  if (!records) {
    const read = readTraceFile(opts.traceFile || defaultTraceFile(env))
    records = read.records
    skippedLines = read.skippedLines
  }
  const evalReport = opts.evalReport || readEvalReport(opts.evalDir || defaultEvalDir())
  const view = presentAskQuality(summarise(records, evalReport))
  view.skippedLines = (opts.records ? 0 : skippedLines)
  view.traceFileLabel = 'app/.ask-traces/traces.jsonl'
  return view
}
