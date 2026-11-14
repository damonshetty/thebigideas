import Link from 'next/link'
import { PORTFOLIO_MESSAGE } from '@/lib/portfolio'
/** Shown instead of a form when portfolio mode (PORTFOLIO_MODE=true) has switched it off. */
export default function PortfolioOff({ what }: { what: string }) {
  return (<section className="card" role="note" aria-label="Turned off in portfolio mode">
    <h1>{what} is turned off</h1>
    <p>{PORTFOLIO_MESSAGE}</p>
    <p><Link href="/">Back to the home page</Link> · <Link href="/method">How the scoring method works</Link></p>
  </section>)
}
