import { NextRequest, NextResponse } from 'next/server'
import { portfolioBlocks, portfolioRefusal } from './lib/portfolio'
/** CSRF protection for every form/JSON POST under /actions: the request must come from this site's own origin.
 *  Browsers always send Origin on POST (and Sec-Fetch-Site); a cross-site form or fetch gets 403 before any handler runs. */
export function proxy(req: NextRequest) {
  // Portfolio mode (PORTFOLIO_MODE=true): refuse sign-up, sign-in, voting, comments, submissions and other writes.
  if (portfolioBlocks(req.method, req.nextUrl.pathname)) {
    const wantsJson = req.nextUrl.pathname.startsWith('/api/') || (req.headers.get('accept') || '').includes('application/json') || (req.headers.get('content-type') || '').includes('application/json')
    return portfolioRefusal(wantsJson)
  }
  if (req.method !== 'POST' || !req.nextUrl.pathname.startsWith('/actions/')) return NextResponse.next()
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site')
  const allowed = new Set([req.nextUrl.origin, `${req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')}://${req.headers.get('host')}`, process.env.NEXT_PUBLIC_SITE_URL].filter(Boolean))
  const ok = origin ? allowed.has(origin) : site === 'same-origin'
  return ok ? NextResponse.next() : new NextResponse('Forbidden: cross-site request', { status: 403 })
}
export const config = { matcher: ['/actions/:path*', '/api/:path*'] }
