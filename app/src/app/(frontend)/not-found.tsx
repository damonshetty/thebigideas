import Link from 'next/link'
export const metadata = { title: 'Page not found' }
export default function NotFound() {
  return (<article className="error-page">
    <h1>We could not find that page</h1>
    <p>It may have moved, or the idea may not be published yet.</p>
    <ul><li><Link href="/search">Search all ideas</Link></li><li><Link href="/ranking">See the Big Ideas Score ranking</Link></li><li><Link href="/">Go to the home page</Link></li></ul>
  </article>)
}
