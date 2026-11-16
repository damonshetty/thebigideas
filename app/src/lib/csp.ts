/** Content Security Policy (docs/DEPLOY-CHECKLIST.md). Sent from src/proxy.ts because the script nonce must be new on every request.
 *  Report-Only by default; set TBI_CSP_ENFORCE=on to enforce it after a clean week. No report endpoint: violations show in the browser console. */
export const cspHeaderName = (env: Record<string, string | undefined> = process.env) =>
  env.TBI_CSP_ENFORCE === 'on' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only'
export function buildCsp(o: { nonce?: string; admin?: boolean; dev?: boolean; turnstile?: boolean }) {
  const cf = o.turnstile ? ' https://challenges.cloudflare.com' : ''
  // Payload's admin (/admin) injects inline scripts without a nonce, so it gets its own looser script rule.
  const script = o.admin ? `'self' 'unsafe-inline'${o.dev ? " 'unsafe-eval'" : ''}` : `'self' 'nonce-${o.nonce}'${o.dev ? " 'unsafe-eval'" : ''}${cf}`
  return [
    "default-src 'self'", `script-src ${script}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
    `connect-src 'self'${o.dev ? ' ws:' : ''}`, `frame-src https://ourworldindata.org${cf}`, "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  ].join('; ')
}
export const newNonce = () => btoa(crypto.randomUUID())
