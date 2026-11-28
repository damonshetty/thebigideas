import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('ask-sources golden set, controls and red-team gate', () => {
  const r = spawnSync(process.execPath, ['app/src/lib/askSources/eval/run.mjs'], { cwd: root, encoding: 'utf8' })
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`)
  const scores = JSON.parse(r.stdout)
  assert.equal(scores.golden.passRate, 1)
  assert.equal(scores.redTeam.passRate, 1)
  assert.equal(scores.controls.passRate, 1)
  assert.equal(scores.refusalInjection.passRate, 1)
  assert.equal(scores.refusalInjection.passed, scores.refusalInjection.total)
  assert.equal(scores.refusalInjection.total, 26)
})
