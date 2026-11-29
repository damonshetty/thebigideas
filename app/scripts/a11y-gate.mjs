/**
 * Gating axe run. Zero serious violations and zero critical violations.
 * Writes results.json and summary.md with the GitHub run id and the commit.
 */
import { runA11y } from './a11y-run.mjs'
import { judgeAxe, renderAxeSummary, verifyA11yPin } from './a11y-judge.mjs'
import { defaultResultsDir, publishSummary, runIdentity, writeResultFiles } from '../src/lib/askSources/eval/report.mjs'

const identity = runIdentity()
if (identity.githubActions && (!identity.githubRunId || !identity.commitSha)) {
  process.stderr.write('GitHub Actions did not provide the run id and the commit, so the result would be incomplete.\n')
  process.exit(1)
}

const locked = verifyA11yPin()
let report = { violations: [], reflow: [], errors: [], menuOpened: false, noindex: false }
let crashed = null
if (locked.ok) {
  try {
    report = await runA11y({ announce: false })
  } catch (err) {
    crashed = String(err.message || err)
  }
}

const ran = locked.ok && !crashed
const judged = ran ? judgeAxe(report) : { ok: false, serious: 0, critical: 0, moderate: 0, minor: 0, reasons: [] }
const reasons = [...(locked.errors || []), ...(crashed ? [crashed] : []), ...judged.reasons]
const artifact = {
  gate: 'axe-accessibility',
  checkName: 'CI gates / Axe accessibility',
  ok: ran && judged.ok,
  ran,
  identity,
  thresholds: { serious: 0, critical: 0 },
  counts: {
    serious: judged.serious,
    critical: judged.critical,
    moderate: judged.moderate,
    minor: judged.minor,
  },
  noindex: report.noindex === true,
  menuOpened: report.menuOpened === true,
  reflowCount: report.reflow?.length || 0,
  pagesChecked: report.pagesChecked || 0,
  pins: { pagesSha256: locked.pagesSha256 || '' },
  pinErrors: locked.errors || [],
  reasons,
  violations: report.violations || [],
  reflow: report.reflow || [],
}
const markdown = renderAxeSummary(artifact)
const written = writeResultFiles(defaultResultsDir('axe'), artifact, markdown)
publishSummary(markdown)
process.stdout.write(markdown)
if (!artifact.ok) {
  if (identity.githubActions) {
    const brief = reasons[0] || 'see the summary'
    process.stdout.write(`::error title=Axe accessibility::Failed. ${brief}\n`)
  }
  process.stderr.write(`Results: ${written.jsonPath}\n`)
  process.exit(1)
}
