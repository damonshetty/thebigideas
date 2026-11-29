/**
 * Portfolio mode (PORTFOLIO_MODE=true, off by default): a read-only showcase of the site.
 * - Only ideas and facts that staff have confirmed are shown: a published, non-EXAMPLE idea with at least one
 *   confirmed official, primary or secondary fact. With nothing confirmed yet, the lists show their empty states.
 * - Sign-up, sign-in, voting, comments, For/Against points, reports, fact suggestions and submissions are off:
 *   the controls are hidden and the server refuses the requests with a polite message (see proxy.ts).
 * - noindex is unchanged (it is always on until Damon approves indexing).
 * Read at request time, so it can be switched with a restart, no rebuild.
 */
export const portfolioMode = (env: Record<string, string | undefined> = process.env) => env.PORTFOLIO_MODE === 'true'

export const PORTFOLIO_MESSAGE =
  'Sorry, this is turned off. The site is in portfolio mode: a read-only showcase, so sign-up, sign-in, voting, comments and submissions are switched off. Nothing was saved.'

/** POST routes under /actions that portfolio mode refuses. Account export and delete stay on (data rights). */
export const PORTFOLIO_BLOCKED_ACTIONS = ['signup', 'vote', 'comment', 'argument', 'submit', 'submit-check', 'correction', 'report', 'forgot-password', 'similar', 'confirm-fact', 'moderate']

/** True when portfolio mode must refuse this request. */
export function portfolioBlocks(method: string, pathname: string, env?: Record<string, string | undefined>) {
  if (!portfolioMode(env)) return false
  const m = method.toUpperCase()
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return false
  const a = pathname.match(/^\/actions\/([^/?#]+)/)
  if (a) return PORTFOLIO_BLOCKED_ACTIONS.includes(a[1])
  // Payload REST and GraphQL writes, including /api/users/login, sign-up via the API and password resets.
  if (pathname.startsWith('/api/')) return pathname !== '/api/users/logout'
  return false
}

/** The polite refusal: JSON for API and fetch callers, a small HTML page for plain form posts. */
export function portfolioRefusal(wantsJson: boolean) {
  const headers = { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store' }
  if (wantsJson) return Response.json({ ok: false, portfolioMode: true, error: PORTFOLIO_MESSAGE }, { status: 403, headers })
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Turned off in portfolio mode | The Big Ideas</title></head><body><main><h1>Turned off in portfolio mode</h1><p>${PORTFOLIO_MESSAGE}</p><p><a href="/">Back to the home page</a></p></main></body></html>`
  return new Response(html, { status: 403, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } })
}

/** SQL condition (for raw queries on the ideas table aliased as `alias`) matching portfolio visibility. */
export const portfolioIdeaSql = (alias = 'i') =>
  `${alias}.is_example IS NOT TRUE AND EXISTS (SELECT 1 FROM facts pf WHERE pf.idea_id = ${alias}.id AND pf.status = 'confirmed' AND pf.source_type IN ('official','primary','secondary'))`

/** Route-level guard (defence in depth behind proxy.ts): returns the refusal, or null to carry on. */
export function portfolioGuard(req: Request, env?: Record<string, string | undefined>) {
  const path = new URL(req.url).pathname
  if (!portfolioBlocks(req.method, path, env)) return null
  const h = (k: string) => req.headers.get(k) || ''
  return portfolioRefusal(path.startsWith('/api/') || h('accept').includes('application/json') || h('content-type').includes('application/json'))
}
