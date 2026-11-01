import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../../../seo-ui'
import { methodByVersion } from '@/lib/data'
import { DraftMethodBanner, isProvisional, methodLabel } from '../../../components'
import { MethodTable } from '../../MethodTable'
import { methodDiff, methodPath } from '@/lib/methodVersion'
import { allMethods } from '@/lib/data'
import { db } from '@/lib/payload'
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
  const p = await db()
  const used = (await p.count({ collection: 'scores', where: { methodVersion: { equals: m.id } }, overrideAccess: true })).totalDocs
  const usedEx = (await p.count({ collection: 'scores', where: { and: [{ methodVersion: { equals: m.id } }, { isExample: { equals: true } }] }, overrideAccess: true })).totalDocs
  // Previous version: the recorded one, else the previous published version of the same scope.
  const ms = (await allMethods()) as any[]
  const prev: any = m.previousVersion ? ms.find((x) => x.version === m.previousVersion) : ms.filter((x) => x.scope === m.scope && x.id !== m.id && new Date(x.createdAt) < new Date(m.createdAt))[0]
  const diff = prev ? methodDiff(prev.criteria, m.criteria) : []
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <Breadcrumbs crumbs={[{ name: 'Method', path: '/method' }, { name: `v${m.version}` }]} here={methodPath(m.version)} />
    <h1>Method v{m.version} <span className={`tag ${isProvisional(m.status) ? 'draft' : ''}`}>{methodLabel(m.status)}</span></h1>
    {isProvisional(m.status) && <DraftMethodBanner version={m.version} />}
    <p className="small muted">{m.approvedAt ? `Approved ${new Date(m.approvedAt).toLocaleDateString('en-GB')}${m.approvedBy ? ` by ${m.approvedBy}` : ''}.` : 'Not approved yet.'}{m.previousVersion && <> Created from <Link href={methodPath(m.previousVersion)}>v{m.previousVersion}</Link>.</>} Scores show the version they were computed with; see <Link href="/method">the current method and full changelog</Link>.</p>
    <p><strong>{used}</strong> score{used === 1 ? '' : 's'} use this version{usedEx ? ` (${usedEx} of them EXAMPLE scores, not real)` : ''}.</p>
    <MethodTable m={m} />
    <h2>What changed</h2>
    {!prev ? <p>This is the first published version.</p> : diff.length ? <ul>{diff.map((d) => <li key={d.key}>{d.label}: {d.from == null ? `added at ${d.to}%` : d.to == null ? `removed (was ${d.from}%)` : `${d.from}% → ${d.to}%`}</li>)}</ul>
      : <p>Same criteria and weights as <Link href={methodPath(prev.version)}>v{prev.version}</Link>.</p>}
    {m.changelog && <><h2>Changelog note</h2><p>{m.changelog}</p></>}
  </div>)
}
