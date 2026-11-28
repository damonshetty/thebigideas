import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('ask quality: tracing, faithfulness and dashboard data', () => {
  const r = spawnSync(process.execPath, ['--test', 'app/src/lib/askSources/quality.test.mjs'], { cwd: root, encoding: 'utf8' })
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`)
})
