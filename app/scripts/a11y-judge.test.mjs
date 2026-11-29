import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MINIMUM_PUBLIC_PAGES,
  MINIMUM_SIGNED_IN_PAGES,
  PAGES_PATH,
  PIN_PATH,
  checkA11yPin,
  judgeAxe,
  renderAxeSummary,
  verifyA11yPin,
} from './a11y-judge.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))

function cleanReport(overrides = {}) {
  return {
    violations: [],
    reflow: [],
    errors: [],
    menuOpened: true,
    noindex: true,
    ...overrides,
  }
}

test('the page list matches its fingerprint and stays at least 25 public and 6 signed-in pages', () => {
  const locked = verifyA11yPin()
  assert.deepEqual(locked.errors, [])
  assert.equal(locked.ok, true)
  assert.ok(locked.spec.pages.length >= MINIMUM_PUBLIC_PAGES)
  assert.ok(locked.spec.signedIn.length >= MINIMUM_SIGNED_IN_PAGES)
  assert.equal(locked.spec.pages.length, 25)
  assert.equal(locked.spec.signedIn.length, 6)
})

test('a silent edit of the page list fails the lock', () => {
  const pin = JSON.parse(fs.readFileSync(PIN_PATH, 'utf8'))
  const checked = checkA11yPin({
    pagesText: fs.readFileSync(PAGES_PATH, 'utf8').replace('"/ranking"', '"/ranking-removed"'),
    pin,
  })
  assert.equal(checked.ok, false)
  assert.match(checked.errors.join('\n'), /silent edit/)
})

test('zero serious and zero critical passes, including a moderate issue', () => {
  const judged = judgeAxe(cleanReport({
    violations: [{ id: 'region', impact: 'moderate', page: '/', viewport: 'desktop' }],
  }))
  assert.equal(judged.ok, true)
  assert.equal(judged.serious, 0)
  assert.equal(judged.critical, 0)
  assert.equal(judged.moderate, 1)
})

test('one serious or critical violation fails', () => {
  const serious = judgeAxe(cleanReport({
    violations: [{ id: 'color-contrast', impact: 'serious', page: '/', viewport: 'desktop' }],
  }))
  assert.equal(serious.ok, false)
  assert.match(serious.reasons.join('\n'), /serious/)
  const critical = judgeAxe(cleanReport({
    violations: [{ id: 'image-alt', impact: 'critical', page: '/method', viewport: '375' }],
  }))
  assert.equal(critical.ok, false)
  assert.match(critical.reasons.join('\n'), /critical/)
})

test('a looser axe bar is rejected', () => {
  const judged = judgeAxe(cleanReport(), { serious: 1, critical: 0 })
  assert.equal(judged.ok, false)
  assert.match(judged.reasons.join('\n'), /zero serious and zero critical/)
})

test('sideways scroll, a closed menu, or a missing noindex header fails', () => {
  assert.equal(judgeAxe(cleanReport({ reflow: [{ page: '/method', width: 900 }] })).ok, false)
  assert.equal(judgeAxe(cleanReport({ menuOpened: false })).ok, false)
  assert.equal(judgeAxe(cleanReport({ noindex: false })).ok, false)
})

test('the summary names the GitHub run, the commit and the bar', () => {
  const markdown = renderAxeSummary({
    ok: false,
    identity: { githubRunId: '515151', commitSha: 'def456abc' },
    counts: { serious: 1, critical: 0, moderate: 0, minor: 0 },
    noindex: true,
    menuOpened: true,
    reflowCount: 0,
    pinErrors: [],
    reasons: ['1 serious axe violation(s). The bar is zero.'],
    violations: [{ id: 'color-contrast', impact: 'serious', page: '/', viewport: 'desktop' }],
  })
  assert.match(markdown, /failed/)
  assert.match(markdown, /zero/)
  assert.match(markdown, /515151/)
  assert.match(markdown, /def456abc/)
  assert.match(markdown, /color-contrast/)
})

test('CI cannot rewrite the accessibility fingerprint', () => {
  const before = fs.readFileSync(PIN_PATH, 'utf8')
  const r = spawnSync(process.execPath, [path.join(here, 'a11y-write-pin.mjs')], {
    cwd: here,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTIONS: 'true' },
  })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /does not rewrite/)
  assert.equal(fs.readFileSync(PIN_PATH, 'utf8'), before)
})
