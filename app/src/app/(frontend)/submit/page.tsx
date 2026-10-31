import { liveCategories } from '@/lib/data'
import SubmitForm from './SubmitForm'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Submit a new idea' }
export default async function Submit() {
  const cats = (await liveCategories()) as any[]
  return (<div className="prose">
    <h1>Submit a new idea</h1>
    <p className="lede">Every submission is checked by a moderator before it appears in New Ideas.</p>
    <SubmitForm categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
  </div>)
}
