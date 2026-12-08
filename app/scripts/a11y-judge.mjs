/**
 * The axe bar: zero serious violations and zero critical violations.
 * Moderate and minor issues are reported. They do not fail this bar.
 * A page that scrolls sideways, a menu that will not open, a page that
 * cannot be opened, or a missing noindex header does fail the job.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export const PAGES_PATH = path.join(HERE, 'a11y-pages.json')
export const PIN_PATH = path.join(HERE, 'a11y-pin.json')
export const AXE_THRESHOLDS = { serious: 0, critical: 0 }
export const MINIMUM_PUBLIC_PAGES = 18
export const MINIMUM_SIGNED_IN_PAGES = 6

export function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

export function buildA11yPin(pagesText) {
  const spec = JSON.parse(pagesText)
  return {
    pagesSha256: sha256(pagesText),
    publicPages: spec.pages.length,
    signedInPages: spec.signedIn.length,
    seriousMax: AXE_THRESHOLDS.serious,
    criticalMax: AXE_THRESHOLDS.critical,
    note: 'Fingerprint for a11y-pages.json. CI fails if the page list changes and this pin is not updated. Serious and critical axe violations stay at zero.',
  }
}

export function checkA11yPin({ pagesText, pin }) {
  const errors = []
  let spec = null
  try { spec = JSON.parse(pagesText) } catch { errors.push('The accessibility page list is not valid JSON.') }
  if (!pin || typeof pin !== 'object') errors.push('The accessibility pin is missing or unreadable.')
  const pagesSha256 = sha256(pagesText)
  if (pin && pagesSha256 !== pin.pagesSha256) {
    errors.push('The accessibility page list changed and the saved fingerprint was not updated. That is a silent edit of the exam.')
  }
  if (pin && (Number(pin.seriousMax) !== 0 || Number(pin.criticalMax) !== 0)) {
    errors.push('Axe must allow zero serious violations and zero critical violations.')
  }
  if (spec) {
    if (!Array.isArray(spec.pages) || spec.pages.length < MINIMUM_PUBLIC_PAGES) {
      errors.push(`The public page list has ${spec.pages?.length ?? 0} pages. The floor is ${MINIMUM_PUBLIC_PAGES}.`)
    }
    if (!Array.isArray(spec.signedIn) || spec.signedIn.length < MINIMUM_SIGNED_IN_PAGES) {
      errors.push(`The signed-in page list has ${spec.signedIn?.length ?? 0} pages. The floor is ${MINIMUM_SIGNED_IN_PAGES}.`)
    }
    if (pin && spec.pages && pin.publicPages !== spec.pages.length) errors.push('The pin public page count does not match the list.')
    if (pin && spec.signedIn && pin.signedInPages !== spec.signedIn.length) errors.push('The pin signed-in page count does not match the list.')
  }
  return { ok: errors.length === 0, errors, pagesSha256 }
}

export function verifyA11yPin() {
  let pagesText = ''
  let pin = null
  const errors = []
  try { pagesText = fs.readFileSync(PAGES_PATH, 'utf8') } catch { errors.push('The accessibility page list could not be read.') }
  try { pin = JSON.parse(fs.readFileSync(PIN_PATH, 'utf8')) } catch { errors.push('The accessibility pin could not be read.') }
  if (errors.length) return { ok: false, errors, pagesSha256: '', spec: null }
  const checked = checkA11yPin({ pagesText, pin })
  let spec = null
  try { spec = JSON.parse(pagesText) } catch { /* the pin check already recorded this */ }
  return { ...checked, spec }
}

function countImpact(violations, impact) {
  return violations.filter((v) => v.impact === impact).length
}

export function judgeAxe(report, thresholds = AXE_THRESHOLDS) {
  const violations = report?.violations || []
  const serious = countImpact(violations, 'serious')
  const critical = countImpact(violations, 'critical')
  const moderate = countImpact(violations, 'moderate')
  const minor = countImpact(violations, 'minor')
  const reflow = report?.reflow || []
  const errors = report?.errors || []
  const reasons = []
  if (Number(thresholds.serious) !== 0 || Number(thresholds.critical) !== 0) {
    reasons.push('The axe bar must stay at zero serious and zero critical.')
  }
  if (serious > 0) reasons.push(`${serious} serious axe violation(s). The bar is zero.`)
  if (critical > 0) reasons.push(`${critical} critical axe violation(s). The bar is zero.`)
  for (const row of reflow) reasons.push(`${row.page} is ${row.width}px wide at 375px, so it scrolls sideways.`)
  if (report?.menuOpened !== true) reasons.push('The mobile menu did not open.')
  if (report?.noindex !== true) reasons.push('The noindex header was missing on the home page. Indexing stays off.')
  for (const error of errors) reasons.push(`${error.page} could not be checked (${error.viewport}): ${error.message}`)
  return {
    ok: reasons.length === 0,
    serious,
    critical,
    moderate,
    minor,
    reflow: reflow.length,
    errors: errors.length,
    reasons,
  }
}

export function renderAxeSummary(artifact) {
  const id = artifact.identity || {}
  const counts = artifact.counts || {}
  const title = artifact.ok ? 'Axe accessibility: passed' : 'Axe accessibility: failed'
  const lines = [
    `# ${title}`,
    '',
    'This check opens the site in a browser and runs axe on the fixed page list, on a wide screen and at 375 pixels wide. It also opens the mobile menu and the signed-in pages. It does not call a model.',
    '',
    artifact.ok ? '**Result.** Passed.' : '**Result.** Failed.',
    '',
    `**Axe bar.** Serious: ${counts.serious ?? 0}. Critical: ${counts.critical ?? 0}. The bar is zero of each.`,
    '',
    `**Also written down.** Moderate: ${counts.moderate ?? 0}. Minor: ${counts.minor ?? 0}.`,
    '',
  ]
  if (artifact.ran === false) {
    lines.push('The browser check did not run.', '')
  } else {
    lines.push(
      `**noindex.** ${artifact.noindex ? 'The home page still sends the noindex header.' : 'The noindex header was missing.'}`,
      '',
      `**Mobile menu.** ${artifact.menuOpened ? 'Opened.' : 'Did not open.'}`,
      '',
      `**Sideways scroll at 375px.** ${artifact.reflowCount || 0}.`,
      '',
    )
  }
  if (artifact.pinErrors?.length) {
    lines.push('**Page-list lock.** Failed.', '')
    for (const error of artifact.pinErrors) lines.push(`- ${error}`)
    lines.push('')
  } else {
    lines.push('**Page-list lock.** The page list matches its saved fingerprint.', '')
  }
  if (artifact.reasons?.length) {
    lines.push('**What failed.**', '')
    for (const reason of artifact.reasons) lines.push(`- ${reason}`)
    lines.push('')
  }
  const shown = (artifact.violations || []).filter((v) => v.impact === 'serious' || v.impact === 'critical')
  if (shown.length) {
    lines.push('**Serious and critical rules.**', '')
    for (const v of shown) lines.push(`- [${v.impact}] ${v.id} on ${v.page} (${v.viewport})`)
    lines.push('')
  }
  lines.push(
    `**GitHub run.** ${id.githubRunId || 'not a GitHub Actions run'}`,
    `**Commit.** ${id.commitSha || 'unknown'}`,
  )
  if (id.runUrl) lines.push('', id.runUrl)
  lines.push('')
  return lines.join('\n')
}
