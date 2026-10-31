import { siteConfig } from './siteConfig'
/** Turnstile stub: when disabled (local), always passes. When enabled, verifies with Cloudflare (needs TURNSTILE_SECRET). */
export async function verifyTurnstile(token: string | undefined, ip: string) {
  if (!siteConfig.turnstileEnabled) return true
  if (!token || !process.env.TURNSTILE_SECRET) return false
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST',
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET, response: token, remoteip: ip }) })
  return !!(await r.json()).success
}
