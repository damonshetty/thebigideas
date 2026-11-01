import { NextResponse } from 'next/server'
import { limit, clientIp } from './ratelimit'
import { siteConfig } from './siteConfig'
import { db } from './payload'
export async function guard(req: Request, kind: keyof typeof siteConfig.limits | string, needUser = true) {
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  const ip = clientIp(req.headers)
  const [max, win] = siteConfig.limits[kind] ?? [20, 3600]
  const key = `${kind}:${user ? `u${user.id}` : ip}`
  if (needUser && !user) return { p, user: null as any, ip, res: new NextResponse('Please sign in.', { status: 401 }) }
  if (user && (user as any).status === 'suspended') return { p, user, ip, res: new NextResponse('This account is suspended.', { status: 403 }) }
  if (needUser && user && (user as any)._verified === false) return { p, user, ip, res: new NextResponse('Please confirm your email first (check your inbox).', { status: 403 }) }
  if (!(await limit(key, max, win))) return { p, user, ip, res: new NextResponse('Too many requests. Please wait and try again.', { status: 429 }) }
  return { p, user: user as any, ip, res: null as NextResponse | null }
}
