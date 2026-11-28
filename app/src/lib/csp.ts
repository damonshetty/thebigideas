/** Content Security Policy (docs/DEPLOY-CHECKLIST.md). Sent from src/proxy.ts because the script nonce must be new on every request.
 *  Report-Only by default; set TBI_CSP_ENFORCE=on to enforce it after a clean week. No report endpoint: violations show in the browser console.
 *  Public pages allow the Google tag (gtag.js on www.googletagmanager.com) and Analytics collection hosts.
 *  /admin does not: the tag is not loaded there. Ads hosts (doubleclick and a blanket *.google.com) are not listed.
 *  Google's CSP notes: https://developers.google.com/tag-platform/security/guides/csp
 *  UK/EU collection domains include *.analytics.google.com: https://support.google.com/analytics/answer/12017362
 *  A CSP wildcard does not cover the bare host, so analytics.google.com is listed as well as *.analytics.google.com. */
export const cspHeaderName = (env: Record<string, string | undefined> = process.env) =>
  env.TBI_CSP_ENFORCE === 'on' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only'
export function buildCsp(o: { nonce?: string; admin?: boolean; dev?: boolean; turnstile?: boolean }) {
  const cf = o.turnstile ? ' https://challenges.cloudflare.com' : ''
  // Payload's admin (/admin) injects inline scripts without a nonce, so it gets its own looser script rule and no Google hosts.
  const gaScript = o.admin ? '' : ' https://www.googletagmanager.com'
  const gaConnect = o.admin ? '' : ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://analytics.google.com'
  const gaImg = o.admin ? '' : ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com'
  const script = o.admin ? `'self' 'unsafe-inline'${o.dev ? " 'unsafe-eval'" : ''}` : `'self' 'nonce-${o.nonce}'${o.dev ? " 'unsafe-eval'" : ''}${cf}${gaScript}`
  return [
    "default-src 'self'", `script-src ${script}`, "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob:${gaImg}`, "font-src 'self' data:",
    `connect-src 'self'${o.dev ? ' ws:' : ''}${gaConnect}`, `frame-src https://ourworldindata.org${cf}`, "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  ].join('; ')
}
export const newNonce = () => btoa(crypto.randomUUID())
