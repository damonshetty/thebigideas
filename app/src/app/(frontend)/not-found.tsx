import Link from 'next/link'
// robots: null drops the layout's robots tag here; Next.js already adds its own noindex tag to 404s (one tag, still noindex; X-Robots-Tag also set).
export const metadata = { robots: null, title: 'Page not found', description: 'This page does not exist on The Big Ideas. Try the ranking, search or the method page.' }
export default function NotFound() {
  return (<article className="error-page">
    <h1>We could not find that page</h1>
    <p>It may have moved, or the idea may not be published yet.</p>
    <ul><li><Link href="/search">Search all ideas</Link></li><li><Link href="/ranking">See the Big Ideas Score ranking</Link></li><li><Link href="/">Go to the home page</Link></li></ul>
  </article>)
}
