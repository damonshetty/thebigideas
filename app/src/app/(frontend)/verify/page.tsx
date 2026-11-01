import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { db } from '@/lib/payload'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/verify', title: 'Confirm your email', description: 'Confirm the email address for your The Big Ideas account.', alwaysNoindex: true })
export default async function Verify({ searchParams }: any) {
  const { token = '' } = await searchParams
  let ok = false
  if (token) { try { ok = await (await db()).verifyEmail({ collection: 'users', token }) } catch { ok = false } }
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Confirm your email' }]} here='/verify' /><h1>Confirm your email</h1>
    {ok ? <p className="ok">Thanks, your email is confirmed. <Link href="/login">Sign in</Link>.</p> : <p className="err">That link is invalid or already used.</p>}</div>)
}
