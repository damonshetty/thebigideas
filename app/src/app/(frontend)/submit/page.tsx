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
    {!me && <div className="banner warn" role="note">You need to <Link href="/login">sign in</Link> or <Link href="/signup">join</Link> before you can submit. You can read the form and warning first.</div>}
    <SubmitForm categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
  </div>)
}
