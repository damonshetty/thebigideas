import type { KeyboardEvent, Ref } from 'react'
import type { AnalyticsChoice } from '../../lib/analyticsConsent'

/** Presentational banner. Both choices use the same button style. No checkbox. */
export function CookieConsentView({
  open, choice, status, headingRef, settingsRef, onAccept, onReject, onOpenSettings, onKeyDown,
}: {
  open: boolean
  choice: AnalyticsChoice | null
  status: string
  headingRef?: Ref<HTMLHeadingElement>
  settingsRef?: Ref<HTMLButtonElement>
  onAccept: () => void
  onReject: () => void
  onOpenSettings: () => void
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void
}) {
  return (
    <>
      <p className="sr-only" role="status">{status}</p>
      <p className="cookie-settings-row">
        <button type="button" className="cookie-settings" ref={settingsRef} aria-haspopup="dialog" aria-expanded={open} onClick={onOpenSettings}>
          Cookie settings
        </button>
      </p>
      {open && (
        <div className="cookie-banner" role="dialog" aria-modal="false" aria-labelledby="cookie-banner-title" aria-describedby="cookie-banner-desc" onKeyDown={onKeyDown}>
          <div className="wrap">
            <div>
              <h2 id="cookie-banner-title" tabIndex={-1} ref={headingRef}>Cookies for analytics</h2>
              <div id="cookie-banner-desc">
                <p>
                  We can use Google Analytics to count which pages are read. It stays off unless you accept.
                  Rejecting changes nothing else on the site. Read the <a href="/legal/cookie-notice">cookie notice</a> and the <a href="/legal/privacy-policy">privacy policy</a>.
                </p>
                {choice
                  ? <p>Your choice now: analytics {choice === 'accepted' ? 'on' : 'off'}.</p>
                  : <p>You have not chosen yet. Analytics stays off until you accept.</p>}
              </div>
            </div>
            <div className="cookie-actions">
              <button type="button" className="cookie-choice" onClick={onAccept}>Accept analytics</button>
              <button type="button" className="cookie-choice" onClick={onReject}>Reject analytics</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
