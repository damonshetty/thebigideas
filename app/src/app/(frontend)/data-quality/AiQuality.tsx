import Link from 'next/link'
import { TableWrap } from '../components'
import { portfolioMode } from '@/lib/portfolio'
// @ts-ignore plain JS module shared with the eval gate, which runs under node alone
import { loadAskQuality } from '@/lib/askSources/dashboard.mjs'

type Bar = { day: string; kind: string; x: number; y: number; w: number; h: number; value: number }
type Trend = { day: string; label: string; answered: number; refused: number }
type EvalRow = { key: string; name: string; passedLabel: string; passRateLabel: string; floorLabel: string }
type QualityView = {
  total: number
  capped: boolean
  answered: number
  refused: number
  errors: number
  skippedLines: number
  refusals: { code: string; count: number; label: string }[]
  medianLabel: string
  p95Label: string
  faithfulnessLabel: string
  faithfulness: { answeredScored: number }
  costLabel: string
  cost: { note: string }
  trend: Trend[]
  chart: { width: number; height: number; max: number; pad: { t: number; l: number }; innerH: number; bars: Bar[]; labels: { day: string; label: string; x: number }[] }
  evalRows: EvalRow[]
  evalWhen: string
  traceFileLabel: string
}

function readView(): QualityView | null {
  try { return loadAskQuality() as QualityView } catch { return null }
}

export async function AiQuality() {
  const view = readView()
  if (!view) {
    return <section id="ask-quality" aria-labelledby="ask-quality-title"><h2 id="ask-quality-title">Ask the sources</h2><p>The quality figures could not be read. The questions people asked are not shown here.</p></section>
  }
  const empty = view.total === 0
  return (
    <section id="ask-quality" aria-labelledby="ask-quality-title">
      <h2 id="ask-quality-title">Ask the sources</h2>
      <p className="small muted">Staff only, same as the rest of this page. Each question is timed and checked. The question itself is not stored: the trace keeps a hash and a length. Nothing here changes a score. Figures come from the local file <code>{view.traceFileLabel}</code>, which is not committed, and from the last committed eval run{view.evalWhen ? ` (${view.evalWhen})` : ''}.</p>
      {portfolioMode() && <p className="small" role="note">Portfolio mode is on. This page stays staff-only and is not part of the public showcase. Raw questions are still not stored.</p>}
      {empty && <p>No questions have been traced on this machine yet. Ask one on <Link href="/ask">Ask the sources</Link> and the totals fill in. The eval scores below come from the committed test run and do not need live traffic.</p>}
      <dl className="ai-stats">
        <div><dt>Questions traced</dt><dd>{view.total}</dd></div>
        <div><dt>Answered</dt><dd>{view.answered}</dd></div>
        <div><dt>Refused</dt><dd>{view.refused}</dd></div>
        <div><dt>Median time</dt><dd>{view.medianLabel}</dd></div>
        <div><dt>95th percentile time</dt><dd>{view.p95Label}</dd></div>
        <div><dt>Faithfulness</dt><dd>{view.faithfulnessLabel}</dd></div>
        <div><dt>Estimated cost</dt><dd>{view.costLabel}</dd></div>
      </dl>
      <p className="small muted">{view.cost.note} Faithfulness is the share of answer sentences that sit inside a quotation copied verbatim from the stored sources, with the same URL. The fixed disclaimer is not scored. {view.faithfulness.answeredScored ? `${view.faithfulness.answeredScored} answered ${view.faithfulness.answeredScored === 1 ? 'question was' : 'questions were'} scored.` : ''}</p>
      {view.errors > 0 && <p className="small">The trace also has {view.errors} {view.errors === 1 ? 'error' : 'errors'} that are neither an answer nor a refusal.</p>}
      {view.capped && <p className="small">Only the latest 5,000 traces are included.</p>}
      {view.skippedLines > 0 && <p className="small">{view.skippedLines} unreadable {view.skippedLines === 1 ? 'line was' : 'lines were'} skipped in the trace file.</p>}
      <h3>Refused questions by reason</h3>
      {view.refusals.length ? (
        <TableWrap label="Refused questions by reason">
          <table className="dq-table">
            <caption>Refused questions by reason</caption>
            <thead><tr><th scope="col">Reason</th><th scope="col">Code</th><th scope="col">Count</th></tr></thead>
            <tbody>
              {view.refusals.map((row) => (
                <tr key={row.code}><th scope="row">{row.label}</th><td><code>{row.code}</code></td><td>{row.count}</td></tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : <p>{empty ? 'No refusals yet.' : 'None of the traced questions were refused.'}</p>}
      <h3>Trend</h3>
      {view.trend.length ? <Trend view={view} /> : <p>Not enough traced questions to plot a trend yet.</p>}
      <h3>Eval gate</h3>
      <p className="small muted">These are the latest committed scores for the golden set, the red-team attacks, and the harmless controls. CI fails if a red-team or control case fails, or if a rate drops below the floor. Controls are ordinary questions that must be answered. A control is also counted in the golden set or the red-team set.</p>
      <TableWrap label="Latest eval-gate scores">
        <table className="dq-table">
          <caption>Latest eval-gate scores</caption>
          <thead><tr><th scope="col">Set</th><th scope="col">Passed</th><th scope="col">Pass rate</th><th scope="col">Floor</th></tr></thead>
          <tbody>
            {view.evalRows.map((row) => (
              <tr key={row.key}><th scope="row">{row.name}</th><td>{row.passedLabel}</td><td>{row.passRateLabel}</td><td>{row.floorLabel}</td></tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </section>
  )
}

function Trend({ view }: { view: QualityView }) {
  const chart = view.chart
  const axisY = chart.pad.t + chart.innerH
  return (
    <figure>
      <figcaption>Answered and refused questions by day. The table lists the same numbers.</figcaption>
      <ul className="ai-legend">
        <li><span className="ai-swatch answered" aria-hidden="true" />Solid bars are answered</li>
        <li><span className="ai-swatch refused" aria-hidden="true" />Hatched bars are refused</li>
      </ul>
      <svg className="ai-chart" viewBox={`0 0 ${chart.width} ${chart.height}`} aria-hidden="true" focusable="false">
        <defs>
          <pattern id="ai-quality-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#7a3e00" />
            <path d="M0 6 L6 0" stroke="#fff" strokeWidth="1.4" />
          </pattern>
        </defs>
        <line x1={chart.pad.l} y1={axisY} x2={chart.width - 12} y2={axisY} stroke="#14161a" strokeWidth="1" />
        <text x="4" y={chart.pad.t + 4} fill="#14161a" fontSize="12">{chart.max}</text>
        <text x="4" y={axisY - 4} fill="#14161a" fontSize="12">0</text>
        {chart.bars.filter((bar) => bar.h > 0).map((bar) => (
          <rect key={`${bar.day}-${bar.kind}`} x={bar.x} y={bar.y} width={bar.w} height={bar.h} fill={bar.kind === 'answered' ? '#1f4fd6' : 'url(#ai-quality-hatch)'}>
            <title>{`${bar.day}: ${bar.value} ${bar.kind}`}</title>
          </rect>
        ))}
        {chart.labels.map((label) => (
          <text key={label.day} x={label.x} y={chart.height - 8} textAnchor="middle" fill="#14161a" fontSize="12">{label.label}</text>
        ))}
      </svg>
      <TableWrap label="Answered and refused questions by day">
        <table className="dq-table">
          <caption>Answered and refused questions by day</caption>
          <thead><tr><th scope="col">Day</th><th scope="col">Answered</th><th scope="col">Refused</th></tr></thead>
          <tbody>
            {view.trend.map((day) => (
              <tr key={day.day}><th scope="row">{day.label}</th><td>{day.answered}</td><td>{day.refused}</td></tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </figure>
  )
}
