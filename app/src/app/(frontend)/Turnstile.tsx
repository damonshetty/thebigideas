'use client'
import { useEffect, useRef } from 'react'
/** Cloudflare Turnstile widget (explicit render). Adds hidden input "cf-turnstile-response" to the enclosing form.
 *  Shown only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set at build time. */
export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
declare global { interface Window { turnstile?: { render(el: HTMLElement, o: Record<string, unknown>): string; remove(id: string): void } } }
let loading: Promise<void> | null = null
const load = () => loading ??= new Promise<void>((res, rej) => {
  const s = document.createElement('script')
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true
  s.onload = () => res(); s.onerror = () => rej(new Error('turnstile load failed')); document.head.appendChild(s)
})
export default function Turnstile() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!turnstileSiteKey) return
    let id: string | undefined, gone = false
    load().then(() => { if (!gone && ref.current && window.turnstile) id = window.turnstile.render(ref.current, { sitekey: turnstileSiteKey, size: 'flexible' }) }).catch(() => {})
    return () => { gone = true; if (id && window.turnstile) window.turnstile.remove(id) }
  }, [])
  if (!turnstileSiteKey) return null
  return <div ref={ref} className="turnstile" aria-label="Bot check" style={{ marginTop: 16, minHeight: 65 }} />
}
