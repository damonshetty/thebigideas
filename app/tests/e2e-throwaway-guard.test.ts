import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { assertThrowawayDatabase, PC_DATABASE_PORT, THROWAWAY_DATABASE } from '../e2e/throwaway-db.ts'

const ok = { TBI_E2E_THROWAY: '1', DATABASE_URL: 'postgresql://postgres@127.0.0.1:54329/tbi_e2e?sslmode=disable' }

test('throwaway guard accepts only the local throwaway database', () => {
  assert.deepEqual(assertThrowawayDatabase(ok, { envFile: false }), { hostname: '127.0.0.1', port: '54329', database: THROWAWAY_DATABASE })
  assert.throws(() => assertThrowawayDatabase({ ...ok, TBI_E2E_THROWAY: undefined }, { envFile: false }), /TBI_E2E_THROWAY=1/)
  assert.throws(() => assertThrowawayDatabase({ TBI_E2E_THROWAY: '1' }, { envFile: false }), /DATABASE_URL is not set/)
  assert.throws(() => assertThrowawayDatabase({ ...ok, DATABASE_URL: 'postgresql://postgres@127.0.0.1/tbi_e2e' }, { envFile: false }), /no port/)
  assert.throws(() => assertThrowawayDatabase({ ...ok, DATABASE_URL: `postgresql://postgres@127.0.0.1:${PC_DATABASE_PORT}/tbi_e2e` }, { envFile: false }), /5544/)
  assert.throws(() => assertThrowawayDatabase({ ...ok, DATABASE_URL: 'postgresql://postgres@db.example.com:54329/tbi_e2e' }, { envFile: false }), /not on this computer/)
  assert.throws(() => assertThrowawayDatabase({ ...ok, DATABASE_URL: 'postgresql://postgres@127.0.0.1:54329/thebigideas' }, { envFile: false }), /not the throwaway database/)
})

test('throwaway guard refuses the database named in app/.env and never echoes a password', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tbi-e2e-guard-'))
  const envFile = path.join(dir, '.env')
  fs.writeFileSync(envFile, 'DATABASE_URL=postgresql://postgres:from-the-pc@localhost:54329/tbi_e2e\n')
  assert.throws(() => assertThrowawayDatabase(ok, { envFile }), /same database as app\/\.env/)
  const leaked = 'super-secret-password'
  try {
    assertThrowawayDatabase({ TBI_E2E_THROWAY: '1', DATABASE_URL: `postgresql://postgres:${leaked}@db.example.com:54329/tbi_e2e` }, { envFile: false })
    assert.fail('a remote database must be refused')
  } catch (error) {
    assert.match(String((error as Error).message), /not on this computer/)
    assert.equal(String((error as Error).message).includes(leaked), false)
  }
})
