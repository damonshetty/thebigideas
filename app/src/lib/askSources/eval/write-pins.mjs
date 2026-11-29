/**
 * Rewrite fixtures/pins.json from the current case file and seed.
 * Run this only when you mean to change the exam. CI refuses to run it.
 * The rewrite shows up in the pull request; that is the point of the lock.
 */
import fs from 'node:fs'
import { cases } from './cases.mjs'
import { CASES_PATH, PINS_PATH, SEED_PATH, buildPins } from './pins.mjs'

if (process.env.GITHUB_ACTIONS === 'true') {
  process.stderr.write('CI checks the fingerprint. It does not rewrite it.\n')
  process.exit(1)
}

const pins = buildPins({
  casesText: fs.readFileSync(CASES_PATH, 'utf8'),
  seedText: fs.readFileSync(SEED_PATH, 'utf8'),
  cases,
})
fs.writeFileSync(PINS_PATH, `${JSON.stringify(pins, null, 2)}\n`)
process.stdout.write(`Wrote ${PINS_PATH}\n`)
process.stdout.write(`${pins.counts.distinctCases} distinct cases, ${pins.counts.refusalInjection} refusal and injection, ${pins.counts.checksWithCanary} checks with the marker.\n`)
