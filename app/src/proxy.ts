import { NextRequest, NextResponse } from 'next/server'
/** CSRF protection for every form/JSON POST under /actions: the request must come from this site's own origin.
 *  Browsers always send Origin on POST (and Sec-Fetch-Site); a cross-site form or fetch gets 403 before any handler runs. */
export function proxy(req: NextRequest) {
  if (req.method !== 'POST') return NextResponse.next()
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site')
  const allowed = new Set([req.nextUrl.origin, `${req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')}://${req.headers.get('host')}`, process.env.NEXT_PUBLIC_SITE_URL].filter(Boolean))
  const ok = origin ? allowed.has(origin) : site === 'same-origin'
  return ok ? NextResponse.next() : new NextResponse('Forbidden: cross-site request', { status: 403 })
}
export const config = { matcher: ['/actions/:path*'] }
