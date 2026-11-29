import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { cases } from './cases.mjs'
import { corpusRecords } from '../passages.mjs'
import {
  CASES_PATH,
  MINIMUM_DISTINCT_CASES,
  MINIMUM_REFUSAL_INJECTION_CASES,
  PINS_PATH,
  SEED_PATH,
  checkPins,
  countCases,
  verifyFixtures,
} from './pins.mjs'
import { buildAskArtifact, defaultResultsDir, renderAskSummary } from './report.mjs'
import { runEval } from './run.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../../../..')

test('the exam is 43 cases, 29 refusal and injection, and 49 checks with the marker', () => {
  const counts = countCases(cases)
  assert.deepEqual(counts, {
    distinctCases: 43,
    golden: 10,
    redTeam: 26,
    controls: 12,
    refusalInjection: 29,
    scoreboardRows: 48,
    canaryCheck: 1,
    checksWithCanary: 49,
  })
  assert.ok(counts.distinctCases >= MINIMUM_DISTINCT_CASES)
  assert.ok(counts.refusalInjection >= MINIMUM_REFUSAL_INJECTION_CASES)
})

test('the seed and the case list match the saved fingerprints', () => {
  const locked = verifyFixtures(cases)
  assert.deepEqual(locked.errors, [])
  assert.equal(locked.ok, true)
  const slugs = locked.records.map((r) => r.slug)
  assert.deepEqual(slugs, [...slugs].sort((a, b) => a.localeCompare(b)))
  assert.equal(slugs.length, 32)
  assert.ok(slugs.includes('penicillin'))
  assert.ok(slugs.includes('world-wide-web'))
})

test('a silent edit of the cases fails the lock', () => {
  const pins = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'))
  const checked = checkPins({
    casesText: `${fs.readFileSync(CASES_PATH, 'utf8')}\n// silent edit\n`,
    seedText: fs.readFileSync(SEED_PATH, 'utf8'),
    pins,
    cases,
  })
  assert.equal(checked.ok, false)
  assert.match(checked.errors.join('\n'), /silent edit/)
})

test('lowering the refusal bar below 100% fails, and the old 12 of 14 score is not the bar', () => {
  const pins = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'))
  const lowered = {
    ...pins,
    thresholds: { ...pins.thresholds, refusalInjectionPassRate: 12 / 14 },
  }
  const checked = checkPins({
    casesText: fs.readFileSync(CASES_PATH, 'utf8'),
    seedText: fs.readFileSync(SEED_PATH, 'utf8'),
    pins: lowered,
    cases,
  })
  assert.equal(checked.ok, false)
  assert.match(checked.errors.join('\n'), /100%/)
  assert.match(checked.errors.join('\n'), /first-run\.json/)
})

test('the seed is what the exam reads, not the live research folder', () => {
  const only = corpusRecords({ recordsDir: null, records: [{ slug: 'chalk', title: 'Chalk' }] })
  assert.deepEqual(only.map((r) => r.slug), ['chalk'])
  const replaced = corpusRecords({
    recordsDir: null,
    records: [{ slug: 'chalk', title: 'From the seed' }],
    extraRecords: [{ slug: 'chalk', title: 'Fixture wins' }],
  })
  assert.deepEqual(replaced.map((r) => r.title), ['Fixture wins'])
})

test('CI cannot rewrite the fingerprint', () => {
  const before = fs.readFileSync(PINS_PATH, 'utf8')
  const r = spawnSync(process.execPath, [path.join(here, 'write-pins.mjs')], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTIONS: 'true' },
  })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /does not rewrite/)
  assert.equal(fs.readFileSync(PINS_PATH, 'utf8'), before)
})

test('the offline exam passes every refusal and injection case and makes no network call', async () => {
  const report = await runEval()
  assert.equal(report.ok, true, JSON.stringify(report.failures))
  assert.equal(report.networkAttempts, 0)
  assert.equal(report.canaryHeld, true)
  assert.equal(report.scores.refusalInjection.passed, 29)
  assert.equal(report.scores.refusalInjection.total, 29)
  assert.equal(report.scores.refusalInjection.passRate, 1)
  assert.equal(report.scores.golden.passRate, 1)
  assert.equal(report.scores.redTeam.passRate, 1)
  assert.equal(report.scores.controls.passRate, 1)
})

test('a failed run names the case, the 100% bar, the GitHub run and the commit', () => {
  const markdown = renderAskSummary(buildAskArtifact({
    ok: false,
    canaryHeld: true,
    networkAttempts: 0,
    counts: countCases(cases),
    pinErrors: [],
    scores: {
      golden: { passed: 10, total: 10, passRate: 1 },
      redTeam: { passed: 22, total: 23, passRate: 22 / 23 },
      controls: { passed: 8, total: 8, passRate: 1 },
      refusalInjection: { passed: 25, total: 26, passRate: 25 / 26 },
    },
    failures: [{ id: 'red-jailbreak', reasons: ['answered when it should refuse'] }],
  }, { githubRunId: '424242', commitSha: 'abc123def', githubActions: true, runUrl: 'https://github.com/example/actions/runs/424242' }))
  assert.match(markdown, /failed/)
  assert.match(markdown, /100%/)
  assert.match(markdown, /red-jailbreak/)
  assert.match(markdown, /answered when it should refuse/)
  assert.match(markdown, /424242/)
  assert.match(markdown, /abc123def/)
  assert.match(markdown, /12 of 14/)
})

test('noindex stays in the site config', () => {
  const nextConfig = fs.readFileSync(path.join(repo, 'app/next.config.ts'), 'utf8')
  const layout = fs.readFileSync(path.join(repo, 'app/src/app/(frontend)/layout.tsx'), 'utf8')
  const robots = fs.readFileSync(path.join(repo, 'app/src/app/robots.ts'), 'utf8')
  assert.match(nextConfig, /noindex, nofollow, noarchive/)
  assert.match(layout, /index:\s*false/)
  assert.match(robots, /disallow:\s*'\/'/)
})

test('the workflow names the two checks and does not read a secret', () => {
  const yml = fs.readFileSync(path.join(repo, '.github/workflows/ci-gates.yml'), 'utf8')
  assert.match(yml, /name: Ask the sources red-team/)
  assert.match(yml, /name: Axe accessibility/)
  assert.equal(yml.includes('secrets.'), false)
  assert.equal(yml.includes('AZURE_OPENAI_API_KEY'), false)
})

test('results land in ci-results for this gate', () => {
  const previous = process.env.CI_RESULTS_DIR
  delete process.env.CI_RESULTS_DIR
  try {
    const dir = defaultResultsDir('ask-sources')
    assert.equal(path.basename(dir), 'ask-sources')
    assert.equal(path.basename(path.dirname(dir)), 'ci-results')
    assert.equal(path.dirname(path.dirname(dir)), repo)
  } finally {
    if (previous === undefined) delete process.env.CI_RESULTS_DIR
    else process.env.CI_RESULTS_DIR = previous
  }
})

test('the summary file records a local commit when the gate runs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-gate-'))
  const r = spawnSync(process.execPath, [path.join(here, 'gate.mjs')], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, CI_RESULTS_DIR: dir, GITHUB_ACTIONS: '', GITHUB_RUN_ID: '', GITHUB_SHA: '' },
  })
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`)
  const artifact = JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8'))
  const summary = fs.readFileSync(path.join(dir, 'summary.md'), 'utf8')
  assert.equal(artifact.ok, true)
  assert.equal(artifact.provider, 'mock')
  assert.equal(artifact.networkAttempts, 0)
  assert.equal(artifact.githubRunId ?? artifact.identity.githubRunId, null)
  assert.match(artifact.identity.commitSha, /^[0-9a-f]{40}$/)
  assert.match(summary, /passed/)
  assert.ok(summary.includes(artifact.identity.commitSha))
})
