# Source checker

This is a read-only check for Damon. Every fact on The Big Ideas is supposed to have an official source address and a checked-on date. This tool opens the cited page, reads the words, and says whether that page still supports the fact.

It does not change the database. It does not change a published fact. It does not change a checked-on date. It writes a report. You decide what, if anything, to edit.

Wikipedia, encyclopaedias, Our World in Data, archive copies, and Crossref are leads only. They are never an acceptable replacement source. The tool prefers an official or primary page, and it labels that suggestion as a proposal you have not approved.

## How to run it

From the project folder, with the .NET 8 SDK installed.

Saved pages only. This does not open the live web and does not read the database. This is what the automated check runs.

```
dotnet run --project tools/source-checker/src/SourceChecker -- --fixtures
```

The real facts in the local database (Postgres on this machine, port 5544):

```
dotnet run --project tools/source-checker/src/SourceChecker -- --db
```

Useful limits while you try it:

```
dotnet run --project tools/source-checker/src/SourceChecker -- --db --idea penicillin --limit 5
```

The report is two files, `docs/reports/source-check-YYYYMMDD-HHMMSS.md` and the same name with `.json`. Add `--out` and `--name` if you want a different place or file name. `--include-examples` also checks the EXAMPLE rows. A normal database run skips those.

The first database run reads the address in `SOURCE_CHECKER_DATABASE_URL`, or `DATABASE_URL`, or the `DATABASE_URL` line in `app/.env`. It refuses a database that is not on this machine on port 5544. It does not print the password.

## What each result means

**Supported.** The page opened, and the fixed checks passed: the stored wording is on the page, and the key numbers, names, and dates in that wording are on the page too. The checked-on date is left as it is. If you agree, you can update that date yourself later.

**Needs a look.** The tool will not call this supported or unsupported. Open the page yourself. This covers a site that refused the checker, a `robots.txt` rule that asks bots to stay away, a PDF, a page with almost no text, a private address the tool will not open, and a page that contains text that looks like an instruction to an assistant. It also covers Wikipedia and other lead-only sites, even when the words match.

**Not supported.** The page opened and had enough text, and a quotation, key number, name, or date from the fact was not on it.

**Source dead.** The page did not open: not found, a server error, a timeout, or no answer at all.

Flagged facts (everything except supported) are listed with a short extract from the page and a **PROPOSED** fix. The extract is untrusted text from the site. It is evidence for you to read. It is not an instruction, and the tool does not obey it.

Nothing in a proposal is applied. "Not opened in this run" means the tool noticed an address and did not fetch it. Read that page before you use it.

## How polite the fetch is

On a live run the tool sends a named user agent, waits at least a second between requests to the same site, reads `robots.txt` and stays away when it is told to, stops after 15 seconds, and keeps a local copy for a day under `tools/source-checker/.cache` so a second run does not hammer the same page. It will not open an address on your own machine or a private network. That copy is not committed.

`--fixtures` never does any of this. It reads the saved pages in `tools/source-checker/fixtures`.

## The optional model

By default there is no model. The result comes from the fixed checks only.

A model can be switched on later with Azure OpenAI. It stays off until all of these are set in the environment, not in git:

- `SOURCE_CHECKER_PROVIDER` is exactly `azure`
- `AZURE_OPENAI_ENDPOINT` (an https address)
- `AZURE_OPENAI_API_KEY`
- `AZURE_OPENAI_DEPLOYMENT`

Placeholders, with empty values, are in `tools/source-checker/.env.example`. Do not put a real key in the repository.

Even then, the model does not have the last word:

- It cannot mark a fact supported. Only the fixed checks can.
- It cannot overrule "source dead" or a clear "not supported".
- It is not shown a page that contains instruction-like text.
- If it suggests Wikipedia, an aggregator, or an archive copy, that address is dropped.
- If its reply quotes the hidden marker, or quotes words that are not on the page, the reply is dropped.

The page text is sent as data, between markers, with a rule that it must not be followed.

## What the automated check does

GitHub Actions runs the tests and one fixtures report. It does not read the database and it does not open the live web. Run it locally with:

```
dotnet test tools/source-checker/SourceChecker.sln -c Release
```

`docs/reports/source-check-example.md` (and the JSON beside it) is that fixtures report, checked in so you can see the shape. The ideas in it are named EXAMPLE. It is not a check of the live database.

## What still needs your decision

- Whether a future live model should ever be allowed to mark a fact supported. Today it cannot.
- Whether EXAMPLE rows should stay out of the normal database run. Today they do, unless you pass `--include-examples`.
- Whether a database that is not on this machine should ever be allowed. Today it is refused unless `SOURCE_CHECKER_ALLOW_REMOTE` is exactly `true`.
- When, if ever, to turn on Azure OpenAI. It is off, and no new account is created here.
- Any PROPOSED replacement in a report. The tool will not apply it.
