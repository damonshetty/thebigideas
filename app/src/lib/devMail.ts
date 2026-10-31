import fs from 'node:fs'
import path from 'node:path'
/** Local dev mail stub: writes each email to app/.mail/ as JSON. Nothing is sent externally. */
export const MAIL_DIR = path.resolve(process.cwd(), '.mail')
export const devMailAdapter = () => ({
  name: 'dev-mail-stub', defaultFromAddress: 'no-reply@thebigideas.local', defaultFromName: 'The Big Ideas (local)',
  sendEmail: async (msg: any) => {
    fs.mkdirSync(MAIL_DIR, { recursive: true, mode: 0o700 })
    const f = path.join(MAIL_DIR, `${Date.now()}-${String(msg.to).replace(/[^a-z0-9@.]/gi, '_')}.json`)
    fs.writeFileSync(f, JSON.stringify({ to: msg.to, subject: msg.subject, html: msg.html, at: new Date().toISOString() }, null, 2), { mode: 0o600 })
    return { stored: path.basename(f) }
  },
})
