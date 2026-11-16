import { NextRequest, NextResponse } from 'next/server'
import { allowHit, isBotUA } from '@/lib/hits'
import { db } from '@/lib/payload'
import { clientIp } from '@/lib/ratelimit'
import { portfolioMode } from '@/lib/portfolio'
export async function POST(req: NextRequest) {
  // Portfolio mode keeps no visit counts and no IP-keyed throttle rows.
  if (portfolioMode()) return new NextResponse(null, { status: 204 })
  const ua = req.headers.get('user-agent')
  if (isBotUA(ua)) return new NextResponse(null, { status: 204 })
  const ip = clientIp(req.headers)
  if (!(await allowHit(ip))) return new NextResponse('Too many', { status: 429 })
  let path = '/'
  try { path = String((await req.json()).path || '/').slice(0, 200) } catch {}
  if (path.startsWith('/admin')) return new NextResponse(null, { status: 204 })
  const day = new Date().toISOString().slice(0, 10)
  const payload = await db()
  // Atomic upsert via raw SQL on the Payload table
  await (payload.db as any).pool.query(
    `INSERT INTO page_hits (day, path, count, updated_at, created_at) VALUES ($1,$2,1,now(),now())
     ON CONFLICT (day, path) DO UPDATE SET count = page_hits.count + 1, updated_at = now()`, [day, path])
  return new NextResponse(null, { status: 204 })
}
