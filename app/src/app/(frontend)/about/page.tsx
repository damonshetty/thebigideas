import Link from 'next/link'
import { pageMeta, OPERATOR_PLACEHOLDER } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
export const metadata = pageMeta({ path: '/about', title: 'About The Big Ideas', description: 'Who runs The Big Ideas, how ideas are chosen and checked, how the Big Ideas Score differs from the People’s rank, and how to report a mistake.' })
export default function About() {
  return (<div className="prose" style={{ maxWidth: 760 }}>
    <Breadcrumbs crumbs={[{ name: 'About' }]} here="/about" />
    <h1>About The Big Ideas</h1>
    <p className="lede">The Big Ideas is an independent listing that ranks important ideas, discoveries and inventions on published evidence.</p>
    <h2>Who runs this site</h2>
    <p>The Big Ideas (thebigideas.org) is run by <strong>{OPERATOR_PLACEHOLDER}</strong>. The operator’s full name and contact address will be published here and in the <Link href="/legal/terms-of-service">Terms</Link> before launch.</p>
    <p>The site is not affiliated with any of the organisations whose sources we cite, and it is not endorsed by them.</p>
    <h2>How we choose and check facts</h2>
    <ul>
      <li>Every fact on an idea page links to its source and shows the date we checked it.</li>
      <li>We prefer official sources (the body responsible, such as a statistics office or prize committee) and primary sources (the original paper, patent or archive record).</li>
      <li>Reliable secondary sources, such as the IEEE History Center wiki, may be used. Those facts carry a visible “Secondary source” label and do not count towards the Score.</li>
      <li>Wikipedia and other aggregators are used only as leads for research. They are never shown as evidence.</li>
      <li>A member of staff confirms each fact before it appears. An idea cannot be published while any of its facts is unconfirmed.</li>
      <li>We never estimate or invent missing data. Where evidence is missing, the score shows a wider range instead.</li>
    </ul>
    <h2>Two separate rankings</h2>
    <p>The <Link href="/ranking">Big Ideas Score</Link> is worked out from confirmed facts using a <Link href="/method">published, versioned method</Link>. The current weights are a trial and will be reviewed.</p>
    <p>The <Link href="/peoples-rank">People’s rank</Link> is based on members’ votes. It is opinion and never feeds into the Big Ideas Score.</p>
    <h2>Mistakes and corrections</h2>
    <p>If you think a fact, source or credit is wrong, use the Report button on the page or see <Link href="/legal/complaints">Reports, complaints and appeals</Link>. Changes to the scoring method are recorded in the <Link href="/method">method changelog</Link>.</p>
    <h2>Status</h2>
    <p>This is a private preview. Pages are not indexed by search engines, and the legal pages are drafts.</p>
  </div>)
}
