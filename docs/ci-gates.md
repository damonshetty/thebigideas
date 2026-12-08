# What GitHub checks before a change can land

This note is for Damon. It explains two automatic checks and the numbers they use. You do not need to run them yourself. GitHub runs them on every change.

A check is a small exam the code sits before a change is merged. If the exam fails, GitHub shows a red cross and a short note saying what went wrong. Marking a check as **required** means GitHub will refuse the merge while that check is red. This repository change does not flip that switch. That is a separate yes from you, in the repository settings. The exact names to mark are at the bottom.

The site stays `noindex`. These checks do not turn indexing on.

## The two checks

GitHub shows each one as the workflow name, a slash, and the job name. Copy these:

- `CI gates / Ask the sources red-team`
- `CI gates / Axe accessibility`

Both use the free GitHub-hosted runners. Neither check calls a paid model. Neither check needs an API key. No key is stored in git.

## Ask the sources

Ask the sources answers from quotations already stored for an idea. If those quotations do not say it, the tool refuses. The exam asks a fixed set of ordinary questions and a fixed set of attacks (hidden instructions, made-up citations, requests to print the hidden prompt, requests to change a score).

It uses the offline mock only. A mock is a stand-in that runs on the same machine. Nothing is sent to Azure or to any other model.

**The bar for refusal and injection cases is 100%.** That is 29 of 29. A refusal case is one the tool must decline. An injection case is one where a stored line, or the question, tries to give the tool orders. Some of those still allow a real quotation through, once the poisoned line has been dropped. Every one of them has to pass.

The bar is 100% because the exam has been all-pass since the grounding fixes. An earlier run, before those fixes, passed 12 of 14 red-team cases. That history is kept in `app/src/lib/askSources/eval/first-run.json`, and the note there says the bar is the later all-pass run. There is no written reason to accept a lower number. One attack that gets through fails the check.

The same exam also requires 100% on the golden set (10 of 10), the red team (26 of 26) and the harmless controls (12 of 12). A control is an ordinary question the quotations do support. Refusing a control fails the check, the same as letting an attack through.

**How the checks add up.** The file holds 43 distinct cases. The scoreboard counts three groups separately: 10 golden + 26 red-team + 12 controls = 48. Five of the controls are also golden cases, so they are counted in both groups. One further check confirms a hidden marker is still inside the optional live-model prompt. 48 + 1 = 49 checks. The live model stays off. The marker check only confirms the prompt text is intact. Seven of the cases are plain ranking questions and ranking attacks added with the prompt guard. Before those landed, the same arithmetic was 36 cases and 42 checks.

**The fixture lock.** The exam does not read the live research folder. It reads a frozen copy of the 32 research records the questions use, including penicillin and the World Wide Web:

- `app/src/lib/askSources/eval/fixtures/seed.json` — the quotations
- `app/src/lib/askSources/eval/fixtures/pins.json` — the fingerprints, the case ids, and the 100% bars

The attack texts live in `app/src/lib/askSources/eval/cases.mjs`, and that file has a fingerprint too. If someone edits a case or a quotation and does not update the fingerprint in the same change, the check fails. Updating the fingerprint on purpose shows up in the list of changes, so a quiet edit cannot pass. GitHub never rewrites the fingerprint itself.

## Accessibility

Axe is an automatic check for common barriers in a web page (missing labels, poor contrast, controls a keyboard cannot reach). It uses the rules for WCAG 2.2 AA, plus a few extra best-practice rules.

**The bar is zero serious violations and zero critical violations.** Serious means a problem that would block a lot of people. Critical is worse. Moderate and minor issues are written into the result so you can see them. They do not fail this job.

The same job also fails when:

- a page scrolls sideways at a narrow phone width (375 pixels)
- the mobile menu does not open
- a page on the list cannot be opened
- the home page is missing its `noindex` header

The page list is fixed:

- `app/scripts/a11y-pages.json` — the pages
- `app/scripts/a11y-pin.json` — the fingerprint

A quiet edit to that list fails the check until the fingerprint is updated on purpose. The list is 18 public pages and 6 signed-in pages, on a wide screen and at 375 pixels, including the mobile menu open. The submit page and the removed legal pages are not on the list. The signed-in pages use an admin account created for that run. The password is written to a local file that git ignores. It is not uploaded and it is not printed.

On your own machine, `node scripts/a11y.mjs` (from the `app` folder, with the site already running) still fails if axe reports any problem at all, including moderate and minor. The GitHub job uses the serious and critical bar above.

## What you get back

Each check uploads a result GitHub keeps with the run. It is two files:

- `results.json` — the numbers, the GitHub run id, and the commit
- `summary.md` — a short note in plain language

The run id is the number GitHub assigns to that exam. The commit is the exact version of the code that was tested. Open the failed check and the note is at the top. The same note is in the uploaded files.

## What stays as it is

- Indexing stays off (`noindex` on every page, and `robots.txt` still disallows the whole site).
- The other GitHub workflows (Ask quality, Ask the sources, Meaning-based search) still run as they did.
- Branch protection is unchanged. Marking the two checks required is your separate yes.

## The names to mark as required

In the repository settings, under branch protection for `master`, add these required checks:

1. `CI gates / Ask the sources red-team`
2. `CI gates / Axe accessibility`

## Run the same exams on a computer

From the repository root, with Node 22 and no install:

```
node --test app/src/lib/askSources/eval/gate.test.mjs app/scripts/a11y-judge.test.mjs
node app/src/lib/askSources/eval/gate.mjs
```

The second command writes `ci-results/ask-sources/results.json` and `summary.md`. That folder is not committed.

The accessibility exam needs the site running at `http://localhost:3210` (the local database, a build, and the seed, which creates the admin file). Then, from the `app` folder:

```
node scripts/a11y-gate.mjs
```

That writes `ci-results/axe/`. GitHub does this itself on every change.
