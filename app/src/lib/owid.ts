/** Our World in Data chart embeds. Only https://ourworldindata.org/grapher/<slug> URLs are allowed (no other host, subdomain,
 * port, login or path). We embed OWID's own page in an iframe; no Grapher code is copied. Charts are CC BY 4.0: credit required. */
export const OWID_HOST = 'ourworldindata.org'
export const OWID_LICENCE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }
export function owidChartUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  if (u.protocol !== 'https:' || u.hostname !== OWID_HOST || u.port || u.username || u.password) return null
  const m = /^\/grapher\/([a-z0-9-]+)\/?$/.exec(u.pathname)
  if (!m) return null
  const q = new URLSearchParams()
  for (const [k, v] of u.searchParams) if (/^(tab|time|country|facet|uniformYAxis|stackMode|region|xScale|yScale)$/.test(k)) q.set(k, v)
  const qs = q.toString()
  return `https://${OWID_HOST}/grapher/${m[1]}${qs ? `?${qs}` : ''}`
}
export const validateOwidUrl = (v: unknown) => (owidChartUrl(v) ? true : 'Use an Our World in Data chart link like https://ourworldindata.org/grapher/<chart-name>')
