import { NextRequest, NextResponse } from 'next/server'
import { portfolioBlocks, portfolioRefusal } from './lib/portfolio'
import { buildCsp, cspHeaderName, newNonce } from './lib/csp'
/** CSRF protection for every form/JSON POST under /actions: the request must come from this site's own origin.
 *  Browsers always send Origin on POST (and Sec-Fetch-Site); a cross-site form or fetch gets 403 before any handler runs. */
/** Adds the Content Security Policy (with a fresh script nonce) to the request, so Next.js tags its own scripts, and to the response.
 *  Report-Only unless TBI_CSP_ENFORCE=on. Public pages allow www.googletagmanager.com scripts and
 *  *.google-analytics.com / *.analytics.google.com connections. /admin does not. The allowlist is in src/lib/csp.ts. */
function withCsp(req: NextRequest) {
  const p = req.nextUrl.pathname, nonce = newNonce(), name = cspHeaderName()
  const policy = buildCsp({ nonce, admin: p.startsWith('/admin'), dev: process.env.NODE_ENV !== 'production', turnstile: process.env.TBI_TURNSTILE === 'on' })
  const h = new Headers(req.headers); h.set('x-nonce', nonce); h.set(name, policy)
  const res = NextResponse.next({ request: { headers: h } }); res.headers.set(name, policy)
  return res
}
export function proxy(req: NextRequest) {
  // Portfolio mode (PORTFOLIO_MODE=true): refuse sign-up, sign-in, voting, comments, submissions and other writes.
  if (portfolioBlocks(req.method, req.nextUrl.pathname)) {
    const wantsJson = req.nextUrl.pathname.startsWith('/api/') || (req.headers.get('accept') || '').includes('application/json') || (req.headers.get('content-type') || '').includes('application/json')
    return portfolioRefusal(wantsJson)
  }
  if (req.method !== 'POST' || !req.nextUrl.pathname.startsWith('/actions/')) return withCsp(req)
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site')
  const allowed = new Set([req.nextUrl.origin, `${req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')}://${req.headers.get('host')}`, process.env.NEXT_PUBLIC_SITE_URL].filter(Boolean))
  const ok = origin ? allowed.has(origin) : site === 'same-origin'
  return ok ? withCsp(req) : new NextResponse('Forbidden: cross-site request', { status: 403 })
}
// Every route except static build files (the CSP needs a nonce per page); /actions and /api also get the portfolio and CSRF checks.
export const config = { matcher: [{ source: '/((?!_next/static|_next/image|favicon.ico|favicon.svg|og.png).*)' }] }
