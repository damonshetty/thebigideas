/** Fixed pages for the sitemap. Portfolio mode lists only pages that work read-only and have real content:
 *  no People's rank, Score vs crowd or New Ideas (voting and submissions are off), and the teachers' pack only once a confirmed idea exists.
 *  Never listed: /changes (thin for now), EXAMPLE pages, /submit, auth, account, search and staff pages. */
export function sitemapStaticPaths(o: { portfolio: boolean; hasIdeas: boolean }) {
  if (o.portfolio) return ['/', '/ranking', '/method', ...(o.hasIdeas ? ['/teachers'] : [])]
  return ['/', '/ranking', '/peoples-rank', '/score-vs-crowd', '/teachers', '/new-ideas', '/method']
}
