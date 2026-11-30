# Deploy checklist

Work through this in order before **every** deploy, migration or bulk data import. If any step fails, stop. Do not deploy.

## 0. Required first step: backup, restore test, off-box copy, push

All four must be done and ticked before anything else happens.

- [ ] **Backup:** `scripts/backup.sh`
  - This writes `backups/thebigideas-YYYYMMDD-HHMMSS.dump` with a `.sha256` file beside it.
  - It keeps the newest 14 dumps; set `KEEP=n` to change that.
  - Note the dump name and sha256 that it prints.
- [ ] **Restore test:** `scripts/restore-test.sh`, which tests the newest dump by default.
  - The script runs unattended.
  - It must exit `0` and print `sha256: OK` and `restore: OK`.
  - Any non-zero exit means the backup can't be trusted. Fix that before you go on.
- [ ] **Off-box copy:** copy the new `.dump` and its `.sha256` to Damon's PC at `Documents\thebigideas-backup`.
  - Then check the sha256 there. In PowerShell: `Get-FileHash <file> -Algorithm SHA256`.
  - **Never put dumps on GitHub or any other shared or public place.** Dumps contain user emails and password hashes. `backups/` is git-ignored; keep it that way.
- [ ] **Git push:** `git status` is clean apart from `review/`, which is never committed. `git push` to `master` has succeeded.
  - Note the commit hash you are deploying.

## 1. Checks (all must pass)

- [ ] `npm test` runs the unit tests, and `npx tsc --noEmit` checks types.
- [ ] `npm run build`
- [ ] `npm run test:e2e`, plus the a11y checks, the JS budget and the tap-target check (`scripts/taptargets.mjs`).
- [ ] Noindex is still on everywhere until Damon approves indexing: the meta robots tag, the `X-Robots-Tag` header and `robots.txt`. See `docs/LAUNCH-INDEXING.md`.

## 2. Deploy

- [ ] For the chosen Azure App Service plan, follow `docs/deploy-azure-appservice.md`. Do not create Azure resources until Damon has confirmed the monthly cost.
- [ ] Run migrations against the target database, but only after step 0 has been done for **that** database.
- [ ] Deploy the commit you noted. Smoke test the home page, one idea page, sign-in and `/robots.txt`.
- [ ] Record what was deployed and when: the commit, the dump name, its sha256 and the time (UK).

## 3. Rollback

- Code: redeploy the previous commit.
- Data: restore from the dump taken in step 0 with `pg_restore --clean --no-owner`. Rehearse on a scratch database first; `restore-test.sh` does exactly that.

## Content Security Policy (plan, before launch)
**Status (16 Nov 2026): added, Report-Only.** `src/lib/csp.ts` builds the policy and `src/proxy.ts` sends it on every page with a fresh script nonce (it lives in the proxy rather than `next.config` headers because the nonce must change per request). `/admin` gets `script-src 'self' 'unsafe-inline'` because Payload's admin adds inline scripts without a nonce. Checked locally on 16 Nov 2026: 0 reports on 16 pages including /admin's login page, the chart button and an OWID frame; a negative control was reported as expected. There is no report endpoint, so check the browser console. After a clean week live, set `TBI_CSP_ENFORCE=on` to enforce it. Not yet checked: the signed-in admin dashboard.

**Update (28 Nov 2026): still Report-Only.** Public pages also allow `https://www.googletagmanager.com` in `script-src` (the Google tag, gtag.js, not a Tag Manager container) and `https://*.google-analytics.com`, `https://*.analytics.google.com` and `https://analytics.google.com` in `connect-src`. `/admin` does not allow those hosts, and the tag is not loaded there. DoubleClick is not listed. Not checked in a browser against a live Accept, because this change is not deployed. Look at the console after a real accept before turning enforcement on.

Original plan:
- `default-src 'self'`; `img-src 'self' data:`; `style-src 'self' 'unsafe-inline'` (inline styles are used); `script-src 'self'` plus a nonce for Next.js inline scripts (via middleware).
- `frame-src https://ourworldindata.org` (the only third-party frame: click-to-load OWID charts); `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `connect-src 'self'`.
- Check: a11y, e2e, the OWID facade (load a chart), the admin panel (/admin may need its own looser policy), and the browser console for violations.

## Supabase on the free plan

The free plan does not include Pro daily backups or point-in-time recovery, and turning those on is a paid choice. Do not upgrade the organisation, add the IPv4 add-on, or enable PITR unless Damon decides to pay.

- [ ] The backup we control is still our own `pg_dump`, copied only to `C:\Users\damon\Documents\thebigideas-backup`. For the hosted database use `scripts/backup-supabase.sh` with `MIGRATE_DATABASE_URL` (direct connection or session pooler, port 5432). Never commit a dump or put one on GitHub or a cloud drive.
- [ ] For the chosen Azure App Service plan, the running site uses the session pooler (port 5432) as `DATABASE_URL`. Migrations and dumps also use port 5432 (direct or session). Do not use the transaction pooler (port 6543). Never commit either string.
- [ ] If you later deploy on Vercel instead, follow `docs/deploy-vercel-supabase.md`. In that case only, the running site uses the transaction pooler (port 6543) as `DATABASE_URL`, and migrations and dumps still use port 5432.
