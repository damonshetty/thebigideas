import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileTransport, resendTransport, transportFromEnv, mailAdapter } from '../src/lib/mail/index.ts'
test('file transport writes locally, private perms', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mail-'))
  const { id } = await fileTransport(dir).send({ to: 'a@example.test', subject: 'Hi', html: '<p>x</p>', from: 'f' })
  assert.equal(fs.statSync(path.join(dir, id)).mode & 0o777, 0o600)
})
test('env selection: default file, unknown/missing key throws', () => {
  assert.equal(transportFromEnv({}).name, 'file')
  assert.throws(() => transportFromEnv({ MAIL_PROVIDER: 'resend' }))
  assert.throws(() => transportFromEnv({ MAIL_PROVIDER: 'pigeon' }))
})
test('resend transport request shape (fake fetch, nothing sent)', async () => {
  let seen: any
  const t = resendTransport('k', (async (u: any, i: any) => { seen = { u, i }; return new Response(JSON.stringify({ id: 'abc' })) }) as any)
  assert.deepEqual(await t.send({ to: 'a@example.test', subject: 's', html: '<b>h</b>', from: 'f' }), { id: 'abc' })
  assert.equal(seen.u, 'https://api.resend.com/emails'); assert.equal(seen.i.headers.authorization, 'Bearer k')
})
test('payload adapter adds plain-text part', async () => {
  let got: any
  const a = mailAdapter(() => ({ name: 'x', send: async (m) => { got = m; return { id: '1' } } }))()
  await a.sendEmail({ to: 'a@example.test', subject: 's', html: '<p>Hello <b>you</b></p>' })
  assert.equal(got.text, 'Hello you')
})
