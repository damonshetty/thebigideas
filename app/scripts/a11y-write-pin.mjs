/**
 * Rewrite a11y-pin.json from the current page list.
 * Run this only when you mean to change which pages are checked. CI refuses to run it.
 */
import fs from 'node:fs'
import { PAGES_PATH, PIN_PATH, buildA11yPin } from './a11y-judge.mjs'

if (process.env.GITHUB_ACTIONS === 'true') {
  process.stderr.write('CI checks the accessibility fingerprint. It does not rewrite it.\n')
  process.exit(1)
}

const pin = buildA11yPin(fs.readFileSync(PAGES_PATH, 'utf8'))
fs.writeFileSync(PIN_PATH, `${JSON.stringify(pin, null, 2)}\n`)
process.stdout.write(`Wrote ${PIN_PATH}\n`)
process.stdout.write(`${pin.publicPages} public pages, ${pin.signedInPages} signed-in pages.\n`)
