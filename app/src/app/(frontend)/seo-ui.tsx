import Link from 'next/link'
import { breadcrumbLd, ldJson, type Crumb } from '@/lib/seo'
export const JsonLd = ({ data }: { data: unknown }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />
/** Visible breadcrumb trail (nav landmark) plus matching BreadcrumbList JSON-LD. The last crumb is the current page. */
export function Breadcrumbs({ crumbs, here }: { crumbs: Crumb[]; here: string }) {
  const all: Crumb[] = [{ name: 'Home', path: '/' }, ...crumbs]
  return <><nav aria-label="Breadcrumb" className="crumbs"><ol>{all.map((c, n) => <li key={n}>{n < all.length - 1 ? <Link href={c.path!}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}</li>)}</ol></nav>
    <JsonLd data={breadcrumbLd(all, here)} /></>
}
