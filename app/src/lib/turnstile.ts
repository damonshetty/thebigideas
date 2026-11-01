import { siteConfig } from './siteConfig'
/** Cloudflare Turnstile. Off locally (TBI_TURNSTILE unset). When on, needs TURNSTILE_SECRET and NEXT_PUBLIC_TURNSTILE_SITE_KEY.
 *  Cloudflare's public TEST keys (no account needed) are documented in README: site 1x00000000000000000000AA,
 *  secret 1x0000000000000000000000000000000AA (always passes) or 2x0000000000000000000000000000000AA (always fails).
 *  Fails closed: missing token/secret, network error or timeout => false. */
export async function verifyTurnstile(token: string | undefined, ip: string, opts: { enabled?: boolean; secret?: string; fetchImpl?: typeof fetch } = {}) {
  const enabled = opts.enabled ?? siteConfig.turnstileEnabled
  if (!enabled) return true
  const secret = opts.secret ?? process.env.TURNSTILE_SECRET
  if (!token || typeof token !== 'string' || token.length > 2048 || !secret) return false
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip && ip !== 'unknown') body.set('remoteip', ip)
    const r = await (opts.fetchImpl ?? fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) })
    return !!(await r.json()).success
  } catch { return false }
}
