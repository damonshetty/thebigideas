import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import { NextRequest } from 'next/server'
import { proxy } from '../src/proxy'
import { CookieConsentView } from '../src/app/(frontend)/CookieBanner'
import {
  CONSENT_TTL_MS, GA_CONFIG, applyStoredChoice, analyticsMayLoad, consentRecord, deleteGaCookies,
  denyAnalytics, gaSessionCookieName, grantAnalytics, gtagScriptSrc, measurementIdFromEnv,
  readConsent, sendPageView,
} from '../src/lib/analyticsConsent'

const ID = 'G-ZQQ4WZ7BN0'
const here = path.dirname(fileURLToPath(import.meta.url))
const noop = () => {}

function dom(url = 'http://localhost/ranking') {
  return new JSDOM('<!doctype html><html><head></head><body></body></html>', { url, pretendToBeVisual: true })
}
function calls(doc: Document): unknown[][] {
  const w = doc.defaultView as unknown as { dataLayer?: ArrayLike<unknown>[] }
  return (w.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>))
}
function indexOf(list: unknown[][], command: string, action?: string) {
  return list.findIndex((c) => c[0] === command && (action === undefined || c[1] === action))
}
function banner(open: boolean, choice: 'accepted' | 'rejected' | null) {
  return renderToStaticMarkup(React.createElement(CookieConsentView, {
    open, choice, status: '', onAccept: noop, onReject: noop, onOpenSettings: noop,
  }))
}

test('measurement id: empty or invalid loads nothing; the public example id is accepted', () => {
  assert.equal(measurementIdFromEnv({}), '')
  assert.equal(measurementIdFromEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: '' }), '')
  assert.equal(measurementIdFromEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: '  ' }), '')
  assert.equal(measurementIdFromEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: 'GTM-ABCDEF' }), '')
  assert.equal(measurementIdFromEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: 'G-ZQQ4WZ7BN0</script>' }), '')
  assert.equal(measurementIdFromEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: ' G-ZQQ4WZ7BN0 ' }), ID)
  assert.equal(gtagScriptSrc(''), '')
  assert.equal(gtagScriptSrc(ID), 'https://www.googletagmanager.com/gtag/js?id=G-ZQQ4WZ7BN0')
  assert.equal(gtagScriptSrc(ID).includes('gtm.js'), false)
  assert.equal(gaSessionCookieName(ID), '_ga_ZQQ4WZ7BN0')
})

test('stored choice: 6 months, expired or rejected does not load, accepted does', () => {
  const now = 1_700_000_000_000
  const rec = consentRecord('accepted', now)
  assert.equal(rec.expiresAt - now, CONSENT_TTL_MS)
  assert.equal(CONSENT_TTL_MS, 183 * 24 * 60 * 60 * 1000)
  assert.equal(readConsent(JSON.stringify(rec), now + 1000)?.choice, 'accepted')
  assert.equal(readConsent(JSON.stringify(rec), rec.expiresAt), null)
  assert.equal(analyticsMayLoad(readConsent(JSON.stringify(consentRecord('rejected', now)), now)), false)
  assert.equal(analyticsMayLoad(null), false)
  assert.equal(readConsent('not-json'), null)
  assert.equal(readConsent(JSON.stringify({ v: 2, choice: 'accepted', expiresAt: now + 10_000 }), now), null)
})

test('no gtag script or _ga cookie before a choice; reject keeps the tag off', () => {
  const d = dom()
  const doc = d.window.document
  doc.cookie = '_ga=GA1.1.111.222'
  doc.cookie = `_ga_${ID.slice(2)}=GS1.1`
  doc.cookie = 'payload-token=keep-me'
  applyStoredChoice(ID, doc, null)
  assert.equal(doc.getElementById('tbi-gtag'), null)
  assert.equal(doc.cookie.includes('_ga'), false)
  assert.equal(doc.cookie.includes('payload-token=keep-me'), true)
  assert.equal((d.window as unknown as { dataLayer?: unknown }).dataLayer, undefined)
  applyStoredChoice(ID, doc, readConsent(JSON.stringify(consentRecord('rejected'))))
  assert.equal(doc.getElementById('tbi-gtag'), null)
  sendPageView(ID, doc, '/ranking')
  assert.equal(doc.getElementById('tbi-gtag'), null)
})

test('accept loads gtag.js with consent default before config, then analytics granted; ads stay denied', () => {
  const d = dom()
  const doc = d.window.document
  assert.equal(grantAnalytics('', doc), false)
  assert.equal(doc.querySelector('script[src*="googletagmanager"]'), null)
  assert.equal(applyStoredChoice(ID, doc, readConsent(JSON.stringify(consentRecord('accepted'))), 'nonce-abc'), undefined)
  const script = doc.getElementById('tbi-gtag') as HTMLScriptElement
  assert.equal(script.getAttribute('src'), gtagScriptSrc(ID))
  assert.equal(script.getAttribute('nonce'), 'nonce-abc')
  assert.equal(script.async, true)
  const list = calls(doc)
  const def = indexOf(list, 'consent', 'default')
  const upd = indexOf(list, 'consent', 'update')
  const cfg = indexOf(list, 'config')
  assert.ok(def !== -1 && def < cfg, 'consent default before config')
  assert.ok(upd !== -1 && upd < cfg, 'consent update before config')
  assert.deepEqual(list[def][2], {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500,
  })
  assert.deepEqual(list[upd][2], { analytics_storage: 'granted' })
  assert.equal(list[cfg][1], ID)
  assert.equal((list[cfg][2] as { allow_google_signals: boolean }).allow_google_signals, false)
  assert.equal((list[cfg][2] as { allow_ad_personalization_signals: boolean }).allow_ad_personalization_signals, false)
  assert.deepEqual(list[cfg][2], GA_CONFIG)
  for (const c of list) {
    const params = c[2]
    if (!params || typeof params !== 'object') continue
    for (const key of ['ad_storage', 'ad_user_data', 'ad_personalization']) {
      assert.notEqual((params as Record<string, unknown>)[key], 'granted')
    }
  }
  grantAnalytics(ID, doc, 'nonce-abc')
  assert.equal(doc.querySelectorAll('#tbi-gtag').length, 1)
  assert.equal(calls(doc).filter((c) => c[0] === 'consent' && c[1] === 'default').length, 1)
  sendPageView(ID, doc, '/search')
  const view = calls(doc).filter((c) => c[0] === 'event' && c[1] === 'page_view').at(-1)!
  assert.equal((view[2] as { page_location: string }).page_location, 'http://localhost/search')
  assert.equal((view[2] as { page_path: string }).page_path, '/search')
  assert.equal(String((view[2] as { page_location: string }).page_location).includes('?'), false)
})

test('withdrawing consent updates analytics to denied and deletes _ga cookies', () => {
  const d = dom('https://www.thebigideas.org/ranking')
  const doc = d.window.document
  grantAnalytics(ID, doc)
  doc.cookie = '_ga=GA1.1.111.222'
  doc.cookie = '_ga_ZQQ4WZ7BN0=GS1.1.session'
  doc.cookie = 'payload-token=stay'
  const removed = deleteGaCookies(doc)
  assert.deepEqual(removed.sort(), ['_ga', '_ga_ZQQ4WZ7BN0'])
  denyAnalytics(ID, doc)
  assert.equal(doc.cookie.includes('_ga'), false)
  assert.equal(doc.cookie.includes('payload-token=stay'), true)
  const denied = calls(doc).filter((c) => c[0] === 'consent' && c[1] === 'update' && (c[2] as { analytics_storage?: string }).analytics_storage === 'denied')
  assert.ok(denied.length >= 1)
  assert.equal((denied.at(-1)![2] as { ad_storage: string }).ad_storage, 'denied')
  assert.equal((denied.at(-1)![2] as { ad_user_data: string }).ad_user_data, 'denied')
  assert.equal((denied.at(-1)![2] as { ad_personalization: string }).ad_personalization, 'denied')
  sendPageView(ID, doc, '/ranking')
  assert.equal(calls(doc).some((c) => c[0] === 'event' && c[1] === 'page_view'), false)
  const later = dom()
  applyStoredChoice(ID, later.window.document, readConsent(JSON.stringify(consentRecord('rejected'))))
  assert.equal(later.window.document.getElementById('tbi-gtag'), null)
})

test('the tag is not loaded on /admin', () => {
  const d = dom('http://localhost/admin/collections')
  assert.equal(grantAnalytics(ID, d.window.document), false)
  assert.equal(d.window.document.getElementById('tbi-gtag'), null)
  sendPageView(ID, d.window.document, '/admin')
  assert.equal((d.window as unknown as { dataLayer?: unknown }).dataLayer, undefined)
})

test('CSP stays Report-Only; Google hosts on public pages only', () => {
  const page = proxy(new NextRequest('http://localhost:3210/ranking'))
  const h = page.headers.get('content-security-policy-report-only')!
  assert.equal(page.headers.get('content-security-policy'), null)
  assert.match(h, /https:\/\/www\.googletagmanager\.com/)
  assert.match(h, /https:\/\/\*\.google-analytics\.com/)
  assert.match(h, /https:\/\/\*\.analytics\.google\.com/)
  assert.doesNotMatch(h, /doubleclick|googlesyndication/)
  const admin = proxy(new NextRequest('http://localhost:3210/admin'))
  const ah = admin.headers.get('content-security-policy-report-only')!
  assert.equal(admin.headers.get('content-security-policy'), null)
  assert.doesNotMatch(ah, /googletagmanager|google-analytics|analytics\.google/)
})

test('banner: equal buttons, cookie link, no checkbox; settings control stays when the dialog is closed', () => {
  const closed = banner(false, 'accepted')
  assert.match(closed, /Cookie settings/)
  assert.match(closed, /aria-expanded="false"/)
  assert.doesNotMatch(closed, /role="dialog"/)
  const open = banner(true, null)
  assert.match(open, /role="dialog"/)
  assert.match(open, /aria-modal="false"/)
  assert.match(open, /aria-labelledby="cookie-banner-title"/)
  assert.match(open, /href="\/legal\/cookie-notice"/)
  assert.match(open, /href="\/legal\/privacy-policy"/)
  assert.match(open, />Accept analytics</)
  assert.match(open, />Reject analytics</)
  assert.doesNotMatch(open, /type="checkbox"|checked/)
  const classes = [...open.matchAll(/<button type="button" class="([^"]+)">(?:Accept|Reject) analytics<\/button>/g)].map((m) => m[1])
  assert.deepEqual(classes, ['cookie-choice', 'cookie-choice'])
  const css = fs.readFileSync(path.join(here, '../src/app/(frontend)/styles.css'), 'utf8')
  assert.match(css, /\.cookie-choice\{[^}]*background:#fff[^}]*color:#14161a|color:#14161a[^}]*background:#fff/)
  assert.doesNotMatch(css, /\.cookie-choice\.(primary|accept|reject)/)
})

test('wiring: public layout keeps noindex and the banner; admin layout has no tag; env example documents the id', () => {
  const layout = fs.readFileSync(path.join(here, '../src/app/(frontend)/layout.tsx'), 'utf8')
  assert.match(layout, /index: false/)
  assert.match(layout, /CookieConsent/)
  assert.doesNotMatch(layout, /googletagmanager\.com\/gtag/)
  const admin = fs.readFileSync(path.join(here, '../src/app/(payload)/layout.tsx'), 'utf8')
  assert.doesNotMatch(admin, /CookieConsent|googletagmanager|gtag\.js/)
  const env = fs.readFileSync(path.join(here, '../.env.example'), 'utf8')
  assert.match(env, /^NEXT_PUBLIC_GA_MEASUREMENT_ID=G-ZQQ4WZ7BN0$/m)
  const doc = fs.readFileSync(path.join(here, '../../docs/analytics-and-cookies.md'), 'utf8')
  assert.match(doc, /G-ZQQ4WZ7BN0/)
  assert.match(doc, /2 months/)
})
