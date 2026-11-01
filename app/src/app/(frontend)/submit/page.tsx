import Link from 'next/link'
import { currentUser, liveCategories } from '@/lib/data'
import SubmitForm from './SubmitForm'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Submit a new idea' }
export default async function Submit() {
  const cats = (await liveCategories()) as any[]
  const me = await currentUser()
  return (<div className="prose">
    <h1>Submit a new idea</h1>
    <p className="lede">Every submission is checked by a moderator before it appears in New Ideas.</p>
    {!me && <div className="banner gate" role="note"><p><strong>Sign in to submit.</strong> You can read the form and the patent warning first.</p>
      <p className="cta-row"><Link className="btn" href="/login?next=/submit">Sign in</Link> <Link className="btn ghost" href="/signup">Join</Link></p></div>}
    <SubmitForm signedIn={!!me} categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
  </div>)
}
