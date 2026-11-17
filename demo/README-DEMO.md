# The Big Ideas: offline demo (local only)

A self-contained copy of The Big Ideas for screen-sharing in interviews. See `DEMO-GUIDE.md` for how to run it.

- **Two containers** (Docker Compose project `tbi-demo`): `app` (Next.js 16 + Payload CMS v3, Node 24, built from the
  repo's master) and `db` (Postgres 17). The site is published on `127.0.0.1:8090` only, so nothing outside the PC can reach it.
- **Data**: the 17 Nov 2026 03:25 GMT local test backup, sanitised: the one account is replaced by a demo admin with a
  freshly generated password, and sessions, preferences and reset tokens are removed. The database container restores
  it on first start (`db-init/01-restore.sh`) and after `reset-demo.ps1`.
- **Settings**: freshly generated demo secrets (`PAYLOAD_SECRET`, database password) in `tbi-demo-app/.env`, with a
  copy in `private/`. No live keys, no email sending (mail is written to files inside the container), no Turnstile,
  noindex on every page.
- **Flags**: `TBI_WEIGHT_EXPLORER=draft` (the weight sliders with DRAFT research data) and `PORTFOLIO_MODE=false`,
  switchable with `start-demo.ps1 -Portfolio` and `-Sliders draft|on|off`.
- **How it was made**: `demo/make-demo.sh <dump> <out>` in the repo. The demo files (compose file, Dockerfile, scripts,
  this guide) are in the repo under `demo/`. The secrets, dump and `private/` folder are never committed.
