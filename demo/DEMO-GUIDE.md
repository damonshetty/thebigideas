# The Big Ideas: offline demo guide (for interviews from 16 Dec 2026)

This runs a full copy of The Big Ideas on your own PC at **http://localhost:8090**, so you can screen-share it in a Teams
interview. It is a local copy only: it never talks to a live site, sends no email, and nothing you do in it goes anywhere.
Every page says "not indexed, not live" and search engines are told not to index it.

What's in it: the app code from the current master, with the weight sliders. The data is the local test database from
**03:25 GMT on 17 Nov 2026**, with the one account in it replaced by a demo-only admin.

It uses port **8090**, so it does not clash with the Everything Carp demo on 8080. Both can run at once, but stop the one
you're not showing to keep the PC quick.

## Where the files are

`C:\Users\damon\Documents\TheBigIdeas-demo\`

| Item | What it is |
|---|---|
| `DEMO-GUIDE.md` | This guide |
| `README-DEMO.md` | One page on what the demo is and how it's built |
| `start-demo.ps1`, `stop-demo.ps1`, `reset-demo.ps1` | Start, stop and reset the demo |
| `demo\tbi-demo-app.zip` | The ready-to-run demo (Docker files, app source, demo database). Unzips itself to `tbi-demo-app\` |
| `docs\` | The incident review and the case study, for showing in an interview |
| `private\` | **Private, never share or put in GitHub**: the demo admin login and the demo database password |
| `test\` | Results of the test run |
| `MANIFEST-sha256.txt` | SHA-256 of every file, for checking |

## One-off setup (about 20 minutes, do it well before the first interview)

1. **Start Docker Desktop first.** Open it from the Start menu and wait until it says **"Engine running"**.
2. Let PowerShell run the scripts in this folder (once):
   `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
   then unblock the copied files:
   `Get-ChildItem "$env:USERPROFILE\Documents\TheBigIdeas-demo" -Recurse -Filter *.ps1 | Unblock-File`
3. **First start.** The first time, it downloads about 1 GB and builds the app, so do it on good Wi-Fi. It takes
   5-15 minutes. After that, starting takes under a minute and needs no internet.
   ```powershell
   cd "$env:USERPROFILE\Documents\TheBigIdeas-demo"
   .\start-demo.ps1
   ```
   You can also right-click `start-demo.ps1` and choose **Run with PowerShell**. It unzips the demo, starts the
   database (restoring the saved copy the first time), starts the site and opens http://localhost:8090.
4. Click through the pages below once, then run `.\stop-demo.ps1`.

## 10 minutes before an interview

1. Plug in power. Open Docker Desktop and wait for "Engine running".
2. In PowerShell: `cd "$env:USERPROFILE\Documents\TheBigIdeas-demo"` then `.\start-demo.ps1`
3. Wait for `SITE READY: http://localhost:8090`. The browser opens on the home page.
4. Click through the path below once, so every page is warm.
5. In Teams, share the **browser window** (not the whole screen) so notifications don't show. Zoom the browser to 110-125%.

## What to show (3-5 minutes)

1. **Home** (http://localhost:8090/): what the site is, ranking the biggest ideas by a published, sourced method.
2. **The method** (http://localhost:8090/method): the criteria and their weights (method v0.1, marked "Trial, to review"),
   how missing data is handled, and the version history.
3. **Sources and checked-on dates**: open an idea page, for example http://localhost:8090/idea/example-scored-idea.
   Each fact shows its source and the date it was checked. The four published ideas are clearly marked **EXAMPLE**
   (layout only), because no real fact has been confirmed by a person yet. Say so: nothing goes live until it is confirmed.
4. **The ranking** (http://localhost:8090/ranking): it says there are no confirmed facts yet. That's on purpose:
   the official list only uses confirmed facts.
5. **The weight sliders** (http://localhost:8090/method/explore), the best bit to demo live:
   - Move a slider (mouse, or Tab to it and use the arrow keys). The list re-orders straight away.
   - Each idea that moved says why in plain English, for example "Up 3 places because you weighted Reach higher ...".
   - The banner says "Your version, not the official ranking". Nothing is saved.
   - The list is the 32 sourced research records, labelled **DRAFT test data**, because nothing is confirmed yet.
   - Copy the shareable link to show that the weights live in the URL; **Reset** puts the official weights back.
   - At the bottom, the method versions sit side by side with "Your weights", ready for a future v0.2.
6. **What has changed** (http://localhost:8090/changes): the public change log.
7. **The incident review**: open `docs\2026-11-16-postgres-package-missing.md` in this folder (Notepad, or VS Code
   for nicer formatting). It's a short, blameless write-up: what failed, how it was spotted, what was known and unknown,
   and the follow-ups. `docs\case-study.md` is the wider project write-up.
8. Optional: the **admin** at http://localhost:8090/admin, using the login in `private\demo-admin.txt`. Don't show
   that file on screen.

Talking points: Next.js and Payload CMS on Postgres. A published, versioned scoring method. Every fact needs a source
and a person to confirm it before it counts. Missing data is shown as a range, not guessed. Strict security headers
(CSP), accessibility checks (keyboard, screen reader announcements, 44px tap targets), a JavaScript size budget, and
backups with restore tests.

## Switches (optional)

Add these to `start-demo.ps1` (or `reset-demo.ps1`). Running `.\start-demo.ps1` again with no switches goes back to the
default: normal mode, sliders on with DRAFT data.

| What you want | Command |
|---|---|
| Default demo: normal mode, sliders with DRAFT data | `.\start-demo.ps1` |
| Portfolio mode on (read-only showcase: sign-up, voting and submitting are turned off) | `.\start-demo.ps1 -Portfolio` |
| Portfolio mode off | `.\start-demo.ps1` |
| Sliders off (the page and its links disappear) | `.\start-demo.ps1 -Sliders off` |
| Sliders on, confirmed data only (no draft list; shows the polite empty message for now) | `.\start-demo.ps1 -Sliders on` |

In portfolio mode the sliders never show draft data, so the slider page shows its empty message until facts are confirmed.

## Stop and reset

- **Stop**: `.\stop-demo.ps1`. This keeps the data, so the next start is quick.
- **Reset**: `.\reset-demo.ps1`. Use it if the demo data gets changed or messed up. It wipes the demo database and
  restores the saved copy, which takes about a minute.

## Troubleshooting

| Problem | Fix |
|---|---|
| `failed to connect to the docker API ... dockerDesktopLinuxEngine` | Docker Desktop isn't running. Open it, wait for "Engine running", run the script again. |
| Script "cannot be loaded because running scripts is disabled" | Do step 2 of the one-off setup. |
| `port is already allocated` (8090) | Another app is using port 8090. Close it (check with `Get-NetTCPConnection -LocalPort 8090`). The port is built into the app, so closing the other app is the simple fix. |
| First start fails during "npm ci" or downloading | The first start needs internet. Connect and run `.\start-demo.ps1` again. |
| "Site not answering yet" or an error page right after starting | The database is still restoring on the very first start. Wait a minute and refresh, or run `.\start-demo.ps1` again. |
| Data looks wrong | `.\reset-demo.ps1` |
| The ranking says there's nothing to rank | That's expected: nothing has been confirmed yet. Show the slider page, which uses the DRAFT list. |
| The slider page is "not found" | You started it with `-Sliders off`. Run `.\start-demo.ps1` again. |
| Still stuck | `cd tbi-demo-app` then `docker compose logs --tail 50`, or try `.\reset-demo.ps1`. |
