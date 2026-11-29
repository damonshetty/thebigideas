/** Why this rank / what would narrow this draft range. Pure template: stored bands and the published method only. No model. */
import { computeBandRange, parseBand } from './ideaRecords'
import { methodPath } from './methodVersion'

export const NARROW_TITLE = 'Why this rank / What would narrow this score'
export const BANDS_HEADING = 'Bands in this draft range'
export const REVIEW_HEADING = 'Calls awaiting review'
export const GAPS_HEADING = 'What would narrow this draft range'
export const REVIEW_EMPTY = "No band call here is marked as awaiting Damon's review."

/** Stored tag for a band call Damon has not signed off. The reason is never printed. */
const PENDING_REVIEW = /Damon to review|at Damon['’]s request|Damon can change/i

export type MethodCriterion = { key: string; label: string; weight: number; evidence?: string | null }
export type StoredCriterion = { band?: string | null; reason?: string | null }
export type StoredEdit = { criterion?: string | null; band_to?: string | null; edited_why?: string | null }
export type StoredScoring = {
  method_version?: string | null
  criteria?: Record<string, StoredCriterion | null | undefined> | null
  edit_history?: StoredEdit[] | null
}

export type CriterionLine = {
  key: string
  label: string
  weight: number | null
  /** Visible band, e.g. "81–100", or null when there is no band yet. */
  bandLabel: string | null
  empty: boolean
  pendingReview: boolean
  /** Points an empty band adds across the draft range (its published weight). Null when the weights cannot be used. */
  widensBy: number | null
  /** Kind of source already listed on the published method. Null when the method lists none. */
  sourceKind: string | null
}

export type ScoreNarrowing = {
  show: boolean
  methodVersion: string | null
  /** True when the caller passed the published method's criteria. */
  hasMethod: boolean
  weightsOk: boolean
  low: number | null
  high: number | null
  criteria: CriterionLine[]
  pending: CriterionLine[]
  gaps: CriterionLine[]
}

export type IntroParts = { before: string; versionLabel: string | null; href: string | null; after: string }

const HIDDEN: ScoreNarrowing = {
  show: false, methodVersion: null, hasMethod: false, weightsOk: false, low: null, high: null, criteria: [], pending: [], gaps: [],
}

const round1 = (n: number) => Math.round(n * 10) / 10
export const formatPoints = (n: number) => {
  const r = round1(n)
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}
const pointsWord = (n: number) => (round1(n) === 1 ? 'point' : 'points')

const sameBand = (a?: string | null, b?: string | null) => {
  const pa = parseBand(a ?? null), pb = parseBand(b ?? null)
  if (!pa || !pb) return !pa && !pb
  return pa[0] === pb[0] && pa[1] === pb[1]
}

export function bandCallPending(reason: string | null | undefined, edits: StoredEdit[] | null | undefined, key: string, band: string | null | undefined) {
  if (reason && PENDING_REVIEW.test(reason)) return true
  const last = (edits ?? []).filter((e) => e.criterion === key).at(-1)
  return !!last && PENDING_REVIEW.test(last.edited_why || '') && sameBand(last.band_to, band)
}

export function criteriaOf(doc: { criteria?: { key?: string; label?: string; weight?: number; evidence?: string | null }[] } | null | undefined): MethodCriterion[] {
  return (doc?.criteria ?? []).filter((c) => c?.key).map((c) => ({
    key: String(c.key),
    label: String(c.label || c.key).trim() || String(c.key),
    weight: Number(c.weight),
    evidence: typeof c.evidence === 'string' ? c.evidence.trim() : '',
  }))
}

function weightsOk(criteria: MethodCriterion[]) {
  if (!criteria.length || criteria.some((c) => !Number.isFinite(c.weight) || c.weight < 0)) return false
  return Math.abs(criteria.reduce((s, c) => s + c.weight, 0) - 100) < 1e-6
}

/** How much each criterion widens the draft range. An empty or unreadable band widens by its full weight; a stored band widens by the gap inside that band. */
export function rangeWidenings(criteria: { key: string; weight: number }[], bands: Record<string, [number, number] | null | undefined>) {
  const norm: Record<string, [number, number] | null> = {}
  for (const c of criteria) norm[c.key] = bands[c.key] ?? null
  const range = computeBandRange(norm, criteria)
  const rows = criteria.map((c) => {
    const band = norm[c.key]
    const widensBy = band ? round1(((band[1] - band[0]) * c.weight) / 100) : round1(c.weight)
    return { key: c.key, empty: !band, widensBy }
  })
  return { range, rows }
}

export function buildScoreNarrowing(input: {
  methodVersion?: string | null
  criteria?: MethodCriterion[] | null
  scoring?: StoredScoring | null
}): ScoreNarrowing {
  const scoring = input.scoring
  if (!scoring?.criteria) return HIDDEN
  const methodVersion = (input.methodVersion || scoring.method_version || '').trim() || null
  const method = (input.criteria ?? []).filter((c) => c.key)
  const fromMethod = method.length > 0
  const ok = fromMethod && weightsOk(method)
  const keys = fromMethod ? method.map((c) => c.key) : Object.keys(scoring.criteria)
  const byKey = new Map(method.map((c) => [c.key, c]))
  const bands: Record<string, [number, number] | null> = {}
  const lines: CriterionLine[] = keys.map((key) => {
    const spec = byKey.get(key)
    const stored = scoring.criteria?.[key]
    const raw = stored?.band ?? null
    const parsed = parseBand(raw)
    bands[key] = parsed
    const evidence = (spec?.evidence || '').trim()
    return {
      key,
      label: spec?.label || key,
      weight: spec && Number.isFinite(spec.weight) ? spec.weight : null,
      bandLabel: parsed ? `${formatPoints(parsed[0])}–${formatPoints(parsed[1])}` : null,
      empty: !parsed,
      pendingReview: bandCallPending(stored?.reason, scoring.edit_history, key, raw),
      widensBy: ok && spec && !parsed ? round1(spec.weight) : null,
      sourceKind: evidence || null,
    }
  })
  const gaps = lines.filter((c) => c.empty)
  if (!gaps.length) return { ...HIDDEN, methodVersion, hasMethod: fromMethod }
  let low: number | null = null, high: number | null = null
  if (ok) {
    const range = computeBandRange(bands, method)
    low = range.low
    high = range.high
  }
  return { show: true, methodVersion, hasMethod: fromMethod, weightsOk: ok, low, high, criteria: lines, pending: lines.filter((c) => c.pendingReview), gaps }
}

export function introParts(model: ScoreNarrowing): IntroParts {
  const versionLabel = model.methodVersion ? `method v${model.methodVersion}` : null
  const href = model.methodVersion ? methodPath(model.methodVersion) : null
  if (!model.methodVersion) {
    return {
      before: 'This is a draft range. The method version is not stored, so this page does not say how many points each empty band adds. The ranking uses the low end of the draft range. An empty band counts as 0 at that low end.',
      versionLabel: null, href: null, after: '',
    }
  }
  if (!model.hasMethod || !model.weightsOk || model.low == null || model.high == null) {
    const why = model.hasMethod
      ? 'The published weights for this method version do not total 100, so this page does not say how many points each empty band adds.'
      : 'The published method for this version is not available, so this page does not say how many points each empty band adds.'
    return {
      before: 'This is a draft range under ',
      versionLabel, href,
      after: `. ${why} The ranking uses the low end of the draft range. An empty band counts as 0 at that low end.`,
    }
  }
  return {
    before: `This is a draft range of ${formatPoints(model.low)} to ${formatPoints(model.high)} under `,
    versionLabel, href,
    after: `. The ranking uses the low end of the draft range, which is ${formatPoints(model.low)}. An empty band counts as 0 at that low end, and as its full weight at the high end.`,
  }
}

export function bandSentence(c: CriterionLine) {
  const weight = c.weight == null ? '' : ` (${formatPoints(c.weight)}% weight)`
  const band = c.empty || !c.bandLabel ? 'no band yet' : `band ${c.bandLabel}`
  return `${c.label}${weight}: ${band}.${c.pendingReview ? ' Pending review.' : ''}`
}

export function reviewSentence(c: CriterionLine) {
  return `${c.label}: pending review.`
}

export function gapSentence(c: CriterionLine, model: ScoreNarrowing) {
  const kind = c.sourceKind
    ? `The kind of source the method lists for ${c.label} would fill it: ${c.sourceKind}.`
    : `The published method does not list a kind of source for ${c.label}.`
  if (c.widensBy == null || !model.methodVersion) {
    return `${c.label} has no band yet. This empty band widens the draft range, but this page does not say by how many points. ${kind}`
  }
  const n = formatPoints(c.widensBy)
  return `${c.label} has no band yet. This empty band widens the draft range by ${n} ${pointsWord(c.widensBy)}, the full weight of ${c.label} in method v${model.methodVersion}. ${kind}`
}

/** All visible words, in order, with no markup. Used to check the wording. */
export function narrowingText(model: ScoreNarrowing) {
  if (!model.show) return ''
  const intro = introParts(model)
  const lines = [
    NARROW_TITLE,
    `${intro.before}${intro.versionLabel ?? ''}${intro.after}`,
    BANDS_HEADING,
    ...model.criteria.map(bandSentence),
    REVIEW_HEADING,
    ...(model.pending.length ? model.pending.map(reviewSentence) : [REVIEW_EMPTY]),
    GAPS_HEADING,
    ...model.gaps.map((c) => gapSentence(c, model)),
  ]
  return lines.join('\n')
}
