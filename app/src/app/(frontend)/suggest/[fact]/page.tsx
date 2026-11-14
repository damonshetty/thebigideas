import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/payload'
import { currentUser } from '@/lib/data'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../../seo-ui'
import ReportButton from '../../ReportButton'
import SuggestForm from './SuggestForm'
import { portfolioMode } from '@/lib/portfolio'
import PortfolioOff from '../../PortfolioOff'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/suggest', title: 'Suggest a source or correction', description: 'Suggest a better source or a correction for a fact on The Big Ideas. A moderator checks every suggestion.', alwaysNoindex: true })
async function load(id: string) {
  if (!/^\d+$/.test(id)) return null
  const p = await db()
  const f: any = await p.findByID({ collection: 'facts', id, depth: 1, overrideAccess: true, disableErrors: true })
  if (!f || f.status !== 'confirmed' || !['official', 'primary', 'secondary'].includes(f.sourceType) || f.idea?.status !== 'published') return null
  return f
}
export default async function Suggest({ params }: any) {
  if (portfolioMode()) return <PortfolioOff what="Suggesting corrections" />
  const f = await load((await params).fact); if (!f) notFound()
  const me = await currentUser()
  const back = `/idea/${f.idea.slug}`
  return (<div className="prose">
    <Breadcrumbs crumbs={[{ name: f.idea.title, path: back }, { name: 'Suggest a source or correction' }]} here={`/suggest/${f.id}`} />
    <h1>Suggest a source or correction</h1>
    <p className="lede">For the fact <strong>{f.field}: {f.value} {f.unit}</strong> on <Link href={back}>{f.idea.title}</Link>.</p>
    <div className="banner" role="note">
      <p><strong>How this works.</strong> Your suggestion goes to a private moderation queue that only staff can see. It is never published automatically and nobody is emailed. A suggestion is a lead only: the fact stays as it is until a moderator has opened and confirmed an official or primary source.</p>
      <p className="small">Suggestions from members under 18 are always checked by a moderator first, the same as comments. We keep only the fact, your account, the link and your note. See the <Link href="/legal/privacy-policy">privacy notice</Link> and <Link href="/legal/community-guidelines">community guidelines</Link>.</p>
    </div>
    {me ? <SuggestForm factId={f.id} /> : <div className="banner gate" role="note"><p><strong>Sign in to suggest a correction.</strong> You need an account (age 13 or over).</p>
      <p className="cta-row"><Link className="btn" href={`/login?next=/suggest/${f.id}`}>Sign in</Link> <Link className="btn ghost" href="/signup">Join</Link></p></div>}
    <h2>Report a problem instead</h2>
    <p className="small">If this fact is illegal, harmful, defamatory or contains personal information, report it. Reports go to a moderator and are handled under our <Link href="/legal/complaints">complaints process</Link> (Online Safety Act 2023).</p>
    <ReportButton target="facts" id={f.id} label="Report this fact" botCheck={!me} />
  </div>)
}
