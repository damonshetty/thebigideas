/**
 * Google Analytics 4 via the Google tag (gtag.js), not Google Tag Manager.
 *
 * Choice: basic consent mode. The tag file is not requested until the visitor
 * presses Accept. Advanced consent mode would load the tag while consent is
 * denied and still send cookieless pings (IP address included). UK PECR needs
 * consent before analytics cookies, so this site loads nothing until Accept.
 * https://developers.google.com/tag-platform/security/concepts/consent-mode
 * https://developers.google.com/tag-platform/security/guides/consent
 * https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/
 *
 * The tag is hosted at www.googletagmanager.com/gtag/js. That host is where
 * Google serves gtag.js. It is not a GTM container (those use /gtm.js and a GTM- id).
 * https://developers.google.com/tag-platform/gtagjs
 *
 * Consent defaults are queued before `config`. Ads storage stays denied.
 * allow_google_signals and allow_ad_personalization_signals are set false.
 * https://developers.google.com/analytics/devguides/collection/ga4/reference/config
 * https://developers.google.com/tag-platform/security/guides/privacy
 *
 * GA4 has no anonymize_ip switch. Google says it does not log or store individual
 * IP addresses from UK users, and uses the IP only to derive a coarse location:
 * https://support.google.com/analytics/answer/12017362
 */
export const CONSENT_STORAGE_KEY = 'tbi-analytics-consent'
/** About 6 months. Inside the 6–12 month range for remembering this choice. */
export const CONSENT_TTL_MS = 183 * 24 * 60 * 60 * 1000
export const WAIT_FOR_UPDATE_MS = 500

const MEASUREMENT_ID = /^G-[A-Z0-9]+$/

export type AnalyticsChoice = 'accepted' | 'rejected'
export interface StoredConsent { v: 1; choice: AnalyticsChoice; expiresAt: number }

/** Denied before any Google command that could measure. wait_for_update gives the update time to land. */
export const CONSENT_DEFAULT = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  wait_for_update: WAIT_FOR_UPDATE_MS,
} as const

/** Accept turns on analytics storage only. Advertising signals stay denied. */
export const CONSENT_GRANTED_UPDATE = { analytics_storage: 'granted' } as const

export const CONSENT_DENIED_UPDATE = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const

/**
 * send_page_view is false so the first hit is the explicit page_view below, which
 * omits query strings. Google signals and ad personalisation are off.
 * https://developers.google.com/tag-platform/security/guides/privacy
 */
export const GA_CONFIG = {
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
  send_page_view: false,
} as const

type DataLayerEntry = IArguments | unknown[]
interface AnalyticsWindow extends Window {
  dataLayer?: DataLayerEntry[]
  gtag?: (...args: unknown[]) => void
  __tbiGaStarted?: string
}

export function normaliseMeasurementId(id: string | undefined | null): string {
  const trimmed = (id ?? '').trim()
  return MEASUREMENT_ID.test(trimmed) ? trimmed : ''
}

export function measurementIdFromEnv(env: Record<string, string | undefined> = process.env): string {
  return normaliseMeasurementId(env.NEXT_PUBLIC_GA_MEASUREMENT_ID)
}

/** gtag.js URL. Empty when the id is missing or not a GA4 measurement id. */
export function gtagScriptSrc(id: string): string {
  const measurementId = normaliseMeasurementId(id)
  if (!measurementId) return ''
  return `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
}

/** Google names the session cookie `_ga_` plus the container id (measurement id without `G-`). */
export function gaSessionCookieName(id: string): string {
  const measurementId = normaliseMeasurementId(id)
  return measurementId ? `_ga_${measurementId.slice(2)}` : ''
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

export function consentRecord(choice: AnalyticsChoice, now = Date.now()): StoredConsent {
  return { v: 1, choice, expiresAt: now + CONSENT_TTL_MS }
}

/** Null when missing, malformed, the wrong version, or expired. Expired means "no choice": do not load the tag. */
export function readConsent(raw: string | null, now = Date.now()): StoredConsent | null {
  if (!raw) return null
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { return null }
  if (!parsed || typeof parsed !== 'object') return null
  const rec = parsed as Partial<StoredConsent>
  if (rec.v !== 1) return null
  if (rec.choice !== 'accepted' && rec.choice !== 'rejected') return null
  if (typeof rec.expiresAt !== 'number' || !Number.isFinite(rec.expiresAt) || rec.expiresAt <= now) return null
  return { v: 1, choice: rec.choice, expiresAt: rec.expiresAt }
}

export function analyticsMayLoad(stored: StoredConsent | null): boolean {
  return stored?.choice === 'accepted'
}

export function gaCookieNames(cookieHeader: string): string[] {
  const names = cookieHeader.split(';').map((part) => part.split('=')[0]?.trim() ?? '').filter((name) => name.startsWith('_ga'))
  return [...new Set(names)]
}

/** Host-only plus the parent site domain. Google sets the cookie on the registrable domain. */
export function cookieDomainVariants(hostname: string): Array<string | undefined> {
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || /^[\d.]+$/.test(hostname)) return [undefined]
  const labels = hostname.split('.').filter(Boolean)
  const variants: Array<string | undefined> = [undefined, hostname]
  if (labels.length >= 2) {
    const shortMiddle = labels.length >= 3 && labels[labels.length - 2].length <= 3
    const base = (shortMiddle ? labels.slice(-3) : labels.slice(-2)).join('.')
    if (base.includes('.')) variants.push(base, `.${base}`)
  }
  return [...new Set(variants)]
}

export function clearCookieAssignments(name: string, hostname: string, secure: boolean): string[] {
  // Try with and without Secure. A cookie is only removed when the Secure flag matches the one it was set with.
  const tails = secure ? ['', '; Secure'] : ['']
  const lines: string[] = []
  for (const domain of cookieDomainVariants(hostname)) {
    const domainAttr = domain ? `; domain=${domain}` : ''
    for (const secureAttr of tails) lines.push(`${name}=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}${secureAttr}`)
  }
  return lines
}

/** Deletes every cookie whose name starts with `_ga` (covers `_ga` and `_ga_<id>`). Leaves other cookies alone. */
export function deleteGaCookies(doc: Document): string[] {
  const names = gaCookieNames(doc.cookie)
  const view = doc.defaultView
  const hostname = view?.location.hostname ?? ''
  const secure = view?.location.protocol === 'https:'
  for (const name of names) {
    for (const line of clearCookieAssignments(name, hostname, secure)) {
      try { doc.cookie = line } catch { /* a domain the browser rejects is skipped */ }
    }
  }
  return names
}

function installGtag(w: AnalyticsWindow) {
  w.dataLayer = w.dataLayer || []
  if (typeof w.gtag !== 'function') {
    // Same queue as Google's snippet: https://developers.google.com/tag-platform/gtagjs
    w.gtag = function gtag() { w.dataLayer!.push(arguments) }
  }
  return w.gtag
}

function disableFlag(id: string) { return `ga-disable-${id}` }

function setGaDisabled(w: Window, id: string, disabled: boolean) {
  const record = w as unknown as Record<string, unknown>
  if (disabled) record[disableFlag(id)] = true
  else delete record[disableFlag(id)]
}

function gaDisabled(w: Window, id: string) {
  return Boolean((w as unknown as Record<string, unknown>)[disableFlag(id)])
}

/**
 * Loads gtag.js once and queues consent default, then the granted update, then config.
 * Default is always before config. Returns false when nothing was loaded.
 */
export function grantAnalytics(id: string, doc: Document, nonce?: string): boolean {
  const measurementId = normaliseMeasurementId(id)
  const view = doc.defaultView as AnalyticsWindow | null
  if (!measurementId || !view || isAdminPath(view.location.pathname)) return false
  setGaDisabled(view, measurementId, false)
  const gtag = installGtag(view)
  if (view.__tbiGaStarted !== measurementId) {
    gtag('consent', 'default', CONSENT_DEFAULT)
    gtag('consent', 'update', CONSENT_GRANTED_UPDATE)
    if (!doc.getElementById('tbi-gtag')) {
      const script = doc.createElement('script')
      script.id = 'tbi-gtag'
      script.async = true
      script.src = gtagScriptSrc(measurementId)
      if (nonce) script.setAttribute('nonce', nonce)
      doc.head.appendChild(script)
    }
    gtag('js', new Date())
    gtag('config', measurementId, GA_CONFIG)
    view.__tbiGaStarted = measurementId
  } else {
    gtag('consent', 'update', CONSENT_GRANTED_UPDATE)
  }
  return true
}

/**
 * Consent update to denied when the tag is already on the page, plus deletion of `_ga*` cookies.
 * Also sets window['ga-disable-ID'], which Google's privacy guide says stops the tag sending data.
 * Does not load the tag. https://developers.google.com/tag-platform/security/guides/privacy
 */
export function denyAnalytics(id: string, doc: Document): void {
  const measurementId = normaliseMeasurementId(id)
  const view = doc.defaultView as AnalyticsWindow | null
  if (view && measurementId) {
    // Update first. The disable flag, set afterwards, blocks later hits. Google's guide says the flag is checked before a send.
    if (typeof view.gtag === 'function') view.gtag('consent', 'update', CONSENT_DENIED_UPDATE)
    setGaDisabled(view, measurementId, true)
  }
  deleteGaCookies(doc)
}

/** What the banner does on load: accepted loads the tag; anything else does not, and clears `_ga*` cookies. */
export function applyStoredChoice(id: string, doc: Document, stored: StoredConsent | null, nonce?: string): void {
  if (analyticsMayLoad(stored)) grantAnalytics(id, doc, nonce)
  else denyAnalytics(id, doc)
}

/** Page view without the query string, so a search for a name is not sent to Google. */
export function sendPageView(id: string, doc: Document, pathname: string): void {
  const measurementId = normaliseMeasurementId(id)
  const view = doc.defaultView as AnalyticsWindow | null
  if (!measurementId || !view || typeof view.gtag !== 'function') return
  if (isAdminPath(pathname) || isAdminPath(view.location.pathname) || gaDisabled(view, measurementId)) return
  view.gtag('event', 'page_view', {
    page_path: pathname,
    page_location: `${view.location.origin}${pathname}`,
    page_title: doc.title,
    send_to: measurementId,
  })
}
