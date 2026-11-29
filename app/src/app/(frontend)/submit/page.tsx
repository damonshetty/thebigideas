import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { currentUser, liveCategories } from '@/lib/data'
import SubmitForm from './SubmitForm'
import { portfolioMode } from '@/lib/portfolio'
import PortfolioOff from '../PortfolioOff'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/submit', title: 'Submit a new idea', description: 'Submit a new idea to The Big Ideas. Read the Submission Licence and the warning about sharing confidential or patentable ideas first.' })
export default async function Submit() {
  if (portfolioMode()) return <PortfolioOff what="Submitting ideas" />
  const cats = (await liveCategories()) as any[]
  const me = await currentUser()
  return (<div className="prose">
    <Breadcrumbs crumbs={[{ name: 'Submit an idea' }]} here='/submit' /><h1>Submit a new idea</h1>
    <p className="lede">Every submission is checked by a moderator before it appears in New Ideas. The form can point out a similar idea, a missing line, or a personal detail. It does not change your words, and it does not decide.</p>
    {!me && <div className="banner gate" role="note"><p><strong>Sign in to submit.</strong> You can read the form and the patent warning first.</p>
      <p className="cta-row"><Link className="btn" href="/login?next=/submit">Sign in</Link> <Link className="btn ghost" href="/signup">Join</Link></p></div>}
    <SubmitForm signedIn={!!me} categories={cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))} />
  </div>)
}
