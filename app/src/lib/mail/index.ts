import fs from 'node:fs'
import path from 'node:path'
/** Email provider abstraction. Pick with MAIL_PROVIDER: 'file' (default, local stub, nothing leaves the box) or 'resend'.
 *  Adding a provider = one function returning a MailTransport. Secrets come from env only. */
export type MailMessage = { to: string; subject: string; html: string; text?: string; from: string }
export interface MailTransport { name: string; send(m: MailMessage): Promise<{ id: string }> }

export const MAIL_DIR = path.resolve(process.cwd(), '.mail')
export function fileTransport(dir = MAIL_DIR): MailTransport {
  return { name: 'file', async send(m) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    const f = path.join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${m.to.replace(/[^a-z0-9@.]/gi, '_')}.json`)
    fs.writeFileSync(f, JSON.stringify({ ...m, at: new Date().toISOString() }, null, 2), { mode: 0o600 })
    return { id: path.basename(f) }
  } }
}
/** Resend HTTP API (https://resend.com/docs/api-reference/emails/send-email). Not used until Damon picks a provider. */
export function resendTransport(apiKey: string, fetchImpl: typeof fetch = fetch): MailTransport {
  return { name: 'resend', async send(m) {
    const r = await fetchImpl('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: m.from, to: [m.to], subject: m.subject, html: m.html, text: m.text }) })
    if (!r.ok) throw new Error(`resend: HTTP ${r.status}`)
    return { id: String((await r.json()).id ?? '') }
  } }
}
export function transportFromEnv(env: Record<string, string | undefined> = process.env): MailTransport {
  const p = (env.MAIL_PROVIDER || 'file').toLowerCase()
  if (p === 'file') return fileTransport()
  if (p === 'resend') { if (!env.RESEND_API_KEY) throw new Error('MAIL_PROVIDER=resend needs RESEND_API_KEY'); return resendTransport(env.RESEND_API_KEY) }
  throw new Error(`Unknown MAIL_PROVIDER "${p}"`)
}
const stripTags = (h: string) => h.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
/** Payload email adapter wrapping any MailTransport. */
export const mailAdapter = (t: () => MailTransport = transportFromEnv, from = { address: process.env.MAIL_FROM_ADDRESS || 'no-reply@thebigideas.local', name: process.env.MAIL_FROM_NAME || 'The Big Ideas (local)' }) => () => {
  const transport = t()
  return { name: `mail-${transport.name}`, defaultFromAddress: from.address, defaultFromName: from.name,
    sendEmail: async (msg: any) => {
      const html = String(msg.html ?? '')
      return transport.send({ to: String(msg.to), subject: String(msg.subject ?? ''), html, text: msg.text ?? stripTags(html), from: `${from.name} <${from.address}>` })
    } }
}
