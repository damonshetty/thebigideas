// Accessibility check (axe-core, WCAG 2.2 AA tags) on key pages. Bot UA so nothing is counted.
// Any violation type fails this command. The GitHub gate fails on serious and critical axe
// violations (zero allowed), and also on sideways scroll, a closed menu, a missed page, or a missing noindex header.
import { runA11y } from './a11y-run.mjs'

const report = await runA11y()
process.exit(report.violationTypes ? 1 : 0)
