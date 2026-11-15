import Link from 'next/link'
import { methodPath } from '@/lib/methodVersion'
import { howItWorks, type HowInput } from '@/lib/howItWorks'
import { methodLabel } from './components'
export function HowItWorks(props: HowInput) {
  const h = howItWorks(props)
  return (<aside className="card how" aria-labelledby="how-h">
    <h2 id="how-h" className="small-h">{h.heading}</h2>
    <ul className="small">
      <li>{h.method ? <>{h.methodLead} <Link href={methodPath(h.method.version)}>{props.kind === 'score' ? '' : 'method '}v{h.method.version}</Link> ({methodLabel(h.method.status)}). <Link href="/method">How we score</Link>.</> : <>No scoring method is published yet. <Link href="/method">How we score</Link>.</>}</li>
      <li>{h.facts}</li>
      <li>{h.updated}</li>
      {h.ballots && <li>{h.ballots}</li>}
      <li>{h.scoreNote}</li>
      <li>{h.ads} <Link href="/changes">See what has changed</Link>.</li>
    </ul>
  </aside>)
}
