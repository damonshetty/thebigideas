# Source freshness monitor

This is a weekly look at the facts already stored for The Big Ideas. It opens each cited page again and writes the same kind of report as the source checker. You read the report. You decide what, if anything, to edit.

The page named in the request, `https://thebigideas.org/about/source-checks`, does not exist yet. It is there so a site owner can see who asked for the page. Publish that page before you rely on anyone reading it.

## What it does

On a schedule, by default Monday at 06:00 UTC, it reads the stored facts and checks the cited pages. You can also run one check yourself, on this computer, without waiting for Monday.

Each fact comes back as one of four results:

- **Supported.** The page opened, and the fixed checks passed.
- **Needs a look.** The tool will not call this supported or unsupported. Open the page yourself. A page the site asked us not to fetch is in this group.
- **Not supported.** The page opened and had enough text, and a quotation, key number, name, or date from the fact was not on it.
- **Source dead.** The page did not open: not found, a server error, a timeout, or no answer at all.

The report is the same Markdown file and the same JSON file the source checker writes. A short summary is written next to them and printed in the window. The plain-English meanings are in [the source checker note](source-checker.md).

A suggested replacement address is labelled **PROPOSED**. It is a suggestion for you to read. It is not applied.

EXAMPLE rows are left out unless `FRESHNESS_INCLUDE_EXAMPLES` is exactly `true`.

## What it never does

- It never changes the database.
- It never changes a published fact.
- It never changes a checked-on date.
- It never applies a PROPOSED source.
- It never pretends to be a browser, and it does not use a headless browser.
- It does not try to get around a site that says no.
- It does not deploy anything to Azure. This note does not create an account, a resource, or a bill.

## How to run it on Windows

You need the .NET 8 SDK (the same one the source checker uses), Docker Desktop running, and the Azure Functions Core Tools version 4. The Core Tools give you the `func` command. Microsoft publishes the install steps for those tools. This note does not quote a price for them.

Open PowerShell in the repository folder.

Copy the example settings. The copy is yours. It is not committed.

```powershell
Copy-Item tools\freshness-monitor\src\FreshnessMonitor\local.settings.example.json tools\freshness-monitor\src\FreshnessMonitor\local.settings.json
```

Open `local.settings.json` and set `SOURCE_CHECKER_DATABASE_URL` to the local database, on this computer, port 5544. Use the same style of address as the source checker. Leave `SOURCE_CHECKER_ALLOW_REMOTE` as `false`. Do not commit this file.

Start the local storage stand-in. Leave this window open.

```powershell
docker compose -f tools\freshness-monitor\docker-compose.yml up
```

That starts Azurite, a storage program that runs on this computer. It is not an Azure account. The address is `127.0.0.1`. Blob port 10000, queue port 10001, table port 10002.

If you would rather not use Docker, and you have Node.js, this is the same program:

```powershell
npx --yes azurite --silent --location tools\freshness-monitor\.azurite --blobHost 127.0.0.1 --queueHost 127.0.0.1 --tableHost 127.0.0.1 --skipApiVersionCheck
```

In a second window, start the monitor. The database on port 5544 needs to be running already. This command does not start it.

```powershell
cd tools\freshness-monitor\src\FreshnessMonitor
func start
```

The window prints a local address for one check, with a `code`. That code is the key. It stays in the local storage. It is not committed.

To run one check now, in a third window:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:7071/api/freshness/check?code=THE-CODE-FROM-THE-WINDOW"
```

To check one idea only:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:7071/api/freshness/check?code=THE-CODE-FROM-THE-WINDOW" -ContentType "application/json" -Body '{"idea":"penicillin","limit":5}'
```

The reply is the summary. The full report is two files in the `freshness-reports` container: a `.md` file and a `.json` file, plus a `.summary.txt` file.

If you want files you can open in Notepad, change these two lines in `local.settings.json` and start `func` again:

```json
"FRESHNESS_STORAGE": "folder",
"FRESHNESS_REPORT_FOLDER": "tools/freshness-monitor/reports"
```

The weekly run uses the same check. The line `FreshnessSchedule` is six numbers: seconds, minutes, hours, day of the month, month, day of the week. `0 0 6 * * 1` means 06:00 UTC every Monday. A star means "every". Monday is 1. Change that line if you want a different time, then start `func` again.

The on-demand check only runs on this computer. If the program can see that it is inside Azure, it refuses.

## How polite fetching works

The monitor asks for one page at a time from each site, then waits. The default wait is 5 seconds before the next request to that same site. A different site does not have to wait for that gap. You can change the number with `FRESHNESS_PER_HOST_INTERVAL_SECONDS`.

It also refuses to have more than a few requests in flight at once. The default cap is 2 (`FRESHNESS_GLOBAL_CONCURRENCY`). The checker asks for one page and then the next, so a normal run stays at one request at a time. The cap is what stops a later change from firing many requests together.

Before a page is downloaded, the monitor reads that site's `robots.txt` and remembers it for the rest of the run. If the file names this checker (`TheBigIdeasSourceCheck`), that rule is the one we follow. If the file does not name us, we follow the rule for everyone (the `*` line). A matching disallow means the page is not downloaded. The summary says `skipped by robots.txt`. The report itself uses the source checker's sentence: the site's robots.txt asks bots not to fetch this page.

If `robots.txt` cannot be read, the page is not downloaded either.

Each request has 15 seconds to answer (`FRESHNESS_TIMEOUT_SECONDS`). If it times out, or the connection fails, the monitor tries again. The default is two further tries (`FRESHNESS_MAX_RETRIES`). The wait before a retry starts at 2 seconds and doubles each time (`FRESHNESS_RETRY_BACKOFF_SECONDS`). A "not found", a "forbidden", or a "too many requests" is not tried again. Those are answers. We do not keep knocking.

Every request says who it is:

```text
TheBigIdeasSourceCheck/0.1 (+https://thebigideas.org/about/source-checks)
```

That address is a placeholder. The page does not exist yet.

The monitor does not keep a copy of the page between runs, so the next check asks again, at the same slow pace.

The database rules are the ones from the source checker. The address has to be this computer on port 5544. The session is read-only. A database anywhere else is refused unless `SOURCE_CHECKER_ALLOW_REMOTE` is exactly `true`.

## A timeline, if you want one

Tracing is off. The check and the report do not change if you leave it off.

To send a local timeline, set these in the same window before `func start`. They are not secrets.

```powershell
$env:OTEL_EXPORTER_OTLP_ENDPOINT = "http://127.0.0.1:18890"
$env:OTEL_EXPORTER_OTLP_PROTOCOL = "http/protobuf"
```

That is the same shape as the Ask the sources tracing work. If you already run that local dashboard, point this at it. If the collector is not running, the check still finishes. A public address is ignored. An Azure address is ignored. A URL with a username or password is ignored.

The timeline stores counts: how many facts, and how many of each result. It does not store the wording of a fact, the page text, or the database address.

To force it off again, set `OTEL_SDK_DISABLED` to `true`, or `FRESHNESS_OTEL` to `false`, and start `func` again.

## What a later Azure deployment would need

Damon decides whether this ever runs in Azure. Nothing in this folder creates an Azure resource, and this note does not state a price.

Microsoft publishes the prices. A copied number goes out of date, so this note does not copy one. Read these pages before you decide to spend anything:

- [Azure Functions pricing](https://azure.microsoft.com/pricing/details/functions/)
- [Azure Blob Storage pricing](https://azure.microsoft.com/pricing/details/storage/blobs/)

If you later choose to run it there, you would need:

- A Functions app on the isolated .NET 8 worker, and a storage account for the host and for the reports. The prices are on the pages above.
- The database address in the app settings, not in git. The guard still refuses a database that is not on this computer on port 5544, unless `SOURCE_CHECKER_ALLOW_REMOTE` is exactly `true`. Turning that on means the check reads a database that is not on this computer. The session would still be read-only. That is a decision. This monitor does not turn it on.
- The weekly timer would be the run that happens there. The on-demand HTTP check refuses to run when it can see Azure's website variables. If that button should work in Azure too, the refusal has to be changed on purpose.
- The page `https://thebigideas.org/about/source-checks` published, so the name in the request points at a real explanation.
- Tracing kept on a computer you control. An Azure Monitor address is ignored.
- No secret in git. `local.settings.json` stays on your machine.

## What the automated check does

GitHub Actions builds this project and runs the tests. It also runs the source checker's tests. The tests use saved responses and a fake clock. They do not open the live web. If Azurite starts, one test writes a report into it and reads it back.

```powershell
dotnet test tools\source-checker\SourceChecker.sln -c Release
dotnet test tools\freshness-monitor\FreshnessMonitor.sln -c Release
```
