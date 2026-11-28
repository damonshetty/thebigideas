import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('ci gates: fixture lock, thresholds and the red-team run', () => {
  const unit = spawnSync(process.execPath, ['--test', 'app/src/lib/askSources/eval/gate.test.mjs', 'app/scripts/a11y-judge.test.mjs'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.equal(unit.status, 0, `${unit.stdout}\n${unit.stderr}`)
  const gate = spawnSync(process.execPath, ['app/src/lib/askSources/eval/gate.mjs'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.equal(gate.status, 0, `${gate.stdout}\n${gate.stderr}`)
  const artifact = JSON.parse(fs.readFileSync(path.join(root, 'ci-results/ask-sources/results.json'), 'utf8'))
  const summary = fs.readFileSync(path.join(root, 'ci-results/ask-sources/summary.md'), 'utf8')
  assert.equal(artifact.ok, true)
  assert.equal(artifact.checkName, 'CI gates / Ask the sources red-team')
  assert.equal(artifact.scores.refusalInjection.passRate, 1)
  assert.equal(artifact.scores.refusalInjection.total, 26)
  assert.equal(artifact.networkAttempts, 0)
  assert.equal(artifact.provider, 'mock')
  assert.match(artifact.identity.commitSha, /^[0-9a-f]{40}$/)
  assert.match(summary, /100%/)
  assert.ok(summary.includes(artifact.identity.commitSha))
})
