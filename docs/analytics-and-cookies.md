# Analytics and cookies

Plain-English note for Damon. Written 28 November 2026. Nothing in this change is live. The pull request does not deploy the site, does not sign in to Google, and does not spend anything.

## What was added

Visitors can be counted with Google Analytics 4, measurement ID `G-ZQQ4WZ7BN0`. The site uses the Google tag (the file Google calls gtag.js). It does **not** use Google Tag Manager.

The tag is **not loaded** until someone presses **Accept analytics**. Before that, and if they press **Reject analytics**, the browser does not request Google's script and we do not set analytics cookies. That is stricter than Google's "advanced" consent mode, which would load the tag immediately and still send a cookieless ping. UK cookie rules need a yes before analytics cookies, so the tag stays off until Accept.

If they accept, the page tells Google: analytics storage was denied by default, then analytics storage is granted. Advertising storage, ad user data and ad personalisation stay denied. The tag is also set with Google signals off and ad personalisation off (`allow_google_signals` and `allow_ad_personalization_signals` are false). There are no ads on the site.

The choice is remembered in the browser's own storage (not a cookie sent to our server) for about 6 months. The footer of every page has **Cookie settings**, with the same two buttons, so someone can change their mind. Rejecting after an accept tells Google analytics storage is denied and deletes cookies whose names start with `_ga`.

The admin area (`/admin`) does not load the tag. The site is still set to noindex. Portfolio mode and Ask the sources are unchanged. The content security policy is still Report-Only. It now allows the Google tag script and the Analytics connection hosts on public pages only.

If the measurement ID is missing or empty, the site loads no tag and shows no banner.

## How to switch it off

1. In the host's environment, set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to empty (or delete it).
2. Rebuild the site and redeploy. Next.js bakes `NEXT_PUBLIC_` values in at build time, so a restart without a rebuild can leave the old value in the pages.
3. After that deploy, the tag is not loaded and the banner is not shown. A browser that still has old `_ga` cookies deletes them on the next visit.

To turn it on, set `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-ZQQ4WZ7BN0`, then rebuild and redeploy. The value is public. It is not a password. It is written in `app/.env.example` so the name of the setting is documented. Do not put a secret in that file.

## What you need to do in Google Analytics

These are your steps. This change did not log in to Google and did not change any admin setting.

1. Sign in to Google Analytics and check the web stream. The measurement ID should be `G-ZQQ4WZ7BN0`, and the stream URL should be the real site address when you launch.
2. Set data retention to **2 months**. Google’s help page says a standard property can keep user-level and key-event data for 2 months or 14 months. Two months is the shorter one, and it is the recommendation. Follow [Data retention](https://support.google.com/analytics/answer/7667196). The website code cannot save this for you. Until you save it, Google’s own default for the property applies.
3. Turn **Google signals off**, including for the UK. Follow [Activate Google signals](https://support.google.com/analytics/answer/9445345). The tag on the site also asks for signals to be off, but the admin switch is yours.
4. Do not link this property to Google Ads. Do not turn on advertising features.
5. Check the UK and EEA consent settings in the property. Google’s guide is [Set up consent mode on websites](https://developers.google.com/tag-platform/security/guides/consent) and the overview is [Consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode). The site already behaves as basic consent mode: the tag loads only after Accept, and ads signals stay denied.
6. If you see a control for granular location and device data, turn it off for the UK. Google describes that control on [EU, Switzerland, or UK-focused data and privacy](https://support.google.com/analytics/answer/12017362).
7. Confirm the data processing terms in Admin, under account settings. Google’s page is [Data Processing Terms](https://support.google.com/analytics/answer/3379636). Google says a business established in the UK already has the Google Ads Data Processing Terms in the contract, but you should confirm what your account shows. Also read [Safeguarding your data](https://support.google.com/analytics/answer/6004245), where Google says it is the processor for Google Analytics and you are the controller.
8. Open data-sharing settings and turn off sharing you do not want, especially sharing for advertising. Google describes those switches on the safeguarding page linked above.
9. Read the draft [privacy policy](../app/content/legal/privacy-policy.md) and [cookie notice](../app/content/legal/cookie-notice.md). Your name, address and ICO number are still placeholders. If you change the measurement ID, those two pages name `_ga_ZQQ4WZ7BN0` and need a matching edit.
10. When you do the ICO fee self-assessment, answer it with analytics included if this is switched on. See [docs/ico-fee-assessment.md](ico-fee-assessment.md). The self-assessment is yours to complete.

## Before you enforce the content security policy

The policy is still Report-Only (`TBI_CSP_ENFORCE` is not `on`). After a real visit where you press Accept, look at the browser console. If it reports a Google address we did not allow, note it before anyone turns enforcement on. We allowed `https://www.googletagmanager.com` (the tag file), `https://*.google-analytics.com`, `https://*.analytics.google.com` and `https://analytics.google.com`. We did not allow DoubleClick or every `*.google.com` host, because this site does not run ads.

## What this does not change

- The site stays noindex until you say otherwise.
- Portfolio mode is unchanged.
- Ask the sources is unchanged.
- No deploy was done from this work.
