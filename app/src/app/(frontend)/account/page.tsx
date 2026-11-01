import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/data'
import DeleteAccount from './DeleteAccount'
export const metadata = pageMeta({ path: '/account', title: 'Your account', description: 'Manage your The Big Ideas account: display name, privacy settings, data export and deletion.', alwaysNoindex: true })
export const dynamic = 'force-dynamic'
export default async function Account() {
  const me: any = await currentUser()
  if (!me) redirect('/login')
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Your account' }]} here='/account' /><h1>Your account</h1>
    <dl className="kv"><dt>Display name</dt><dd>{me.displayName}</dd><dt>Email</dt><dd>{me.email}</dd>
      <dt>Age group</dt><dd>{me.ageBand === '18+' ? '18 or over' : '13 to 17'}</dd></dl>
    <p className="small muted">Profile, messages, location and ad personalisation are always off on this site.</p>
    <h2>Download your data</h2>
    <p>A file with your account details, votes, comments, submissions and reports. <Link href="/legal/privacy-policy">Privacy policy</Link>.</p>
    <p><a className="btn ghost" href="/actions/account/export" download>Download my data (JSON)</a></p>
    <h2>Delete your account</h2>
    <p>This cannot be undone. We delete your account, votes, unpublished submissions and comments. If someone replied to one of your comments, we keep the reply and replace your words with &ldquo;removed&rdquo;. Ideas already published from your submissions stay up under the Submission Licence, with your name removed.</p>
    <DeleteAccount />
  </div>)
}
