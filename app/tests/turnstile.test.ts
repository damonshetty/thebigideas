import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyTurnstile } from '../src/lib/turnstile.ts'
const fake = (success: boolean, seen: any = {}) => (async (_u: any, init: any) => { seen.body = String(init.body); return new Response(JSON.stringify({ success })) }) as any
test('off: always passes', async () => assert.equal(await verifyTurnstile(undefined, '1.1.1.1', { enabled: false }), true))
test('on: fails closed without token or secret', async () => {
  assert.equal(await verifyTurnstile(undefined, 'x', { enabled: true, secret: 's', fetchImpl: fake(true) }), false)
  assert.equal(await verifyTurnstile('t', 'x', { enabled: true, secret: '', fetchImpl: fake(true) }), false)
})
test('on: follows Cloudflare verdict and sends remoteip', async () => {
  const seen: any = {}
  assert.equal(await verifyTurnstile('t', '1.2.3.4', { enabled: true, secret: 's', fetchImpl: fake(true, seen) }), true)
  assert.match(seen.body, /remoteip=1.2.3.4/)
  assert.equal(await verifyTurnstile('t', 'x', { enabled: true, secret: 's', fetchImpl: fake(false) }), false)
})
test('on: network error fails closed', async () => {
  assert.equal(await verifyTurnstile('t', 'x', { enabled: true, secret: 's', fetchImpl: (async () => { throw new Error('down') }) as any }), false)
})
