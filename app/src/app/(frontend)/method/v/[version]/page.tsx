import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../../../seo-ui'
import { methodByVersion } from '@/lib/data'
import { DraftMethodBanner, isProvisional, methodLabel } from '../../../components'
import { MethodTable } from '../../MethodTable'
import { methodPath } from '@/lib/methodVersion'
export const dynamic = 'force-dynamic'
export async function generateMetadata({ params }: any) {
  const { version } = await params; const m: any = await methodByVersion(decodeURIComponent(version))
  if (!m) return pageMeta({ path: '/method', title: 'Method version not found', description: 'This method version does not exist or is not published.', alwaysNoindex: true })
  return pageMeta({ path: methodPath(m.version), title: `Method v${m.version}`, description: `The Big Ideas Score method, version ${m.version} (${methodLabel(m.status)}): its criteria, weights and changelog note.` })
}
export default async function MethodVersionPage({ params }: any) {
  const { version } = await params
  const m: any = await methodByVersion(decodeURIComponent(version))
  if (!m) notFound()
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <Breadcrumbs crumbs={[{ name: 'Method', path: '/method' }, { name: `v${m.version}` }]} here={methodPath(m.version)} />
    <h1>Method v{m.version} <span className={`tag ${isProvisional(m.status) ? 'draft' : ''}`}>{methodLabel(m.status)}</span></h1>
    {isProvisional(m.status) && <DraftMethodBanner version={m.version} />}
    <p className="small muted">{m.approvedAt ? `Approved ${new Date(m.approvedAt).toLocaleDateString('en-GB')}${m.approvedBy ? ` by ${m.approvedBy}` : ''}.` : 'Not approved yet.'}{m.previousVersion && <> Created from <Link href={methodPath(m.previousVersion)}>v{m.previousVersion}</Link>.</>} Scores show the version they were computed with; see <Link href="/method">the current method and full changelog</Link>.</p>
    <MethodTable m={m} />
    {m.changelog && <><h2>Changelog note</h2><p>{m.changelog}</p></>}
  </div>)
}
