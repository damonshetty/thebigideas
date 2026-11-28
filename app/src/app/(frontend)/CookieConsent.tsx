'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { CookieConsentView } from './CookieBanner'
import {
  CONSENT_STORAGE_KEY, type AnalyticsChoice, applyStoredChoice, consentRecord, deleteGaCookies,
  denyAnalytics, grantAnalytics, normaliseMeasurementId, readConsent, sendPageView,
} from '@/lib/analyticsConsent'

function storageGet(): string | null {
  try { return localStorage.getItem(CONSENT_STORAGE_KEY) } catch { return null }
}
function storageSet(value: string) {
  try { localStorage.setItem(CONSENT_STORAGE_KEY, value) } catch { /* private mode: this page only */ }
}

/** Banner and footer control. The Google tag is not rendered in the HTML; it is added only after Accept. */
export default function CookieConsent({ measurementId, nonce }: { measurementId: string; nonce?: string }) {
  const id = normaliseMeasurementId(measurementId)
  const path = usePathname()
  const [choice, setChoice] = useState<AnalyticsChoice | null>(null)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const settingsRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!id) { deleteGaCookies(document); return }
    const raw = storageGet()
    const stored = readConsent(raw)
    if (raw && !stored) try { localStorage.removeItem(CONSENT_STORAGE_KEY) } catch { /* ignore */ }
    setChoice(stored?.choice ?? null)
    setOpen(stored == null)
    setReady(true)
    applyStoredChoice(id, document, stored, nonce)
  }, [id, nonce])

  useEffect(() => {
    if (!ready || choice !== 'accepted' || !id) return
    sendPageView(id, document, path)
  }, [ready, choice, id, path])

  useEffect(() => {
    document.documentElement.classList.toggle('cookie-open', Boolean(id) && open)
    return () => document.documentElement.classList.remove('cookie-open')
  }, [id, open])

  useEffect(() => { if (open) headingRef.current?.focus() }, [open])

  if (!id) return null

  function save(next: AnalyticsChoice) {
    storageSet(JSON.stringify(consentRecord(next)))
    setChoice(next)
    setOpen(false)
    if (next === 'accepted') {
      grantAnalytics(id, document, nonce)
      setStatus('Analytics accepted. You can change this from Cookie settings in the footer.')
    } else {
      denyAnalytics(id, document)
      setStatus('Analytics rejected. Analytics cookies were removed. You can change this from Cookie settings in the footer.')
    }
    settingsRef.current?.focus()
  }

  return (
    <CookieConsentView
      open={open} choice={choice} status={status} headingRef={headingRef} settingsRef={settingsRef}
      onAccept={() => save('accepted')} onReject={() => save('rejected')} onOpenSettings={() => setOpen(true)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || choice == null) return
        setOpen(false)
        settingsRef.current?.focus()
      }}
    />
  )
}
