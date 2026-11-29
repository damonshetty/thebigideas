# Start the whole local stack with one command

This note is for Damon. It is about starting the website, the database, and the assistant tool together on your own computer. It also opens the timeline page from [tracing.md](tracing.md).

Nothing here creates an account. Nothing is sent to Azure. Azure OpenAI stays off. There is no bill.

## What it is

Aspire is a small program that starts the other programs and shows them on one page. You run it from the repo folder. It stays in that window until you stop it.

The one command, in PowerShell or a terminal, from the repo folder:

```powershell
dotnet run --project aspire/TheBigIdeas.AppHost
```

You need four things installed first:

- Docker Desktop, and it has to be running
- the .NET 10 SDK
- the Aspire command, version 17.0.0
- Node.js 22, which the website already needs

Install the Aspire command once:

```powershell
dotnet tool install -g Aspire.Cli --version 17.0.0
```

If that says it is already installed, use `dotnet tool update -g Aspire.Cli --version 17.0.0` instead. Close the terminal and open it again if the command `aspire` is not found.

## The three local passwords

The database password, the website's Payload secret, and the assistant tool's token are not in git. The file `aspire/TheBigIdeas.AppHost/secrets.example.json` only shows the names. The values that start with `choose-` are not real passwords. Do not copy that file into place and start.

Set your own, once. They are stored in your Windows user profile, outside this repo:

```powershell
dotnet user-secrets set "Parameters:postgres-password" "a-password-you-choose" --project aspire/TheBigIdeas.AppHost
dotnet user-secrets set "Parameters:payload-secret" "a-long-local-string" --project aspire/TheBigIdeas.AppHost
dotnet user-secrets set "Parameters:mcp-token" "a-local-token" --project aspire/TheBigIdeas.AppHost
```

Write the database password down. The first time the database files are created, that password is the one they keep. Later runs must use the same password.

If you would rather be asked, skip those three lines. The command asks in the window. Do not put the answers in a file that git would pick up.

## What comes up

| Program | Where you open it | What it is |
| --- | --- | --- |
| Timeline page | the link printed in the window | the Aspire dashboard |
| Website | http://127.0.0.1:3210 | the Next.js site, in development |
| Assistant tool | http://127.0.0.1:8741/mcp | the MCP server. It wants the token. |
| Database | 127.0.0.1 port 5544 | Postgres 17 with pgvector |

The website waits until the database is ready, and until pgvector is there. The database user name is `postgres`. The database name is `thebigideas`.

Port 4317 is not used. This repo already leaves that port for something else. Traces go to http://127.0.0.1:18890 over plain HTTP. The dashboard also listens for gRPC on 18889. This stack does not send traces there.

The website runs its existing `dev:aspire` script. That applies any pending database migrations, then starts the usual dev server. Ask the sources stays on the offline path. A live model is not called.

## What each dashboard tab shows

The window prints a link. Open that. It is only on this computer.

- **Resources** is the list of programs. You can see the database, the website, and the assistant tool, and whether each one answered its check.
- **Console** is the text each program prints. Look here when one of them did not start.
- **Structured logs** are the log lines a program sent as logs, when it sent any.
- **Traces** is the timeline of one question. The step names are the same ones in [tracing.md](tracing.md). The question itself is not on the timeline.
- **Metrics** is the counts: how long questions took, how often they were refused, and a rough token count. The cost row is still not a bill.

Ask one question on the website, or ask the assistant tool to use `ask`. Then open Traces. You should see one row.

## How this sits next to the compose files

[Pull request 16](https://github.com/damonshetty/thebigideas/pull/16) added the timeline itself, and a compose file that starts only the timeline page. This command builds on that. It does not replace the rules in [tracing.md](tracing.md). The question is still not stored on a step. If the timeline page is missing, the answer is unchanged.

Use one timeline page at a time.

- This command starts the page for you. You do not set `OTEL_EXPORTER_OTLP_ENDPOINT` yourself.
- The compose file is still there for when you start the website or the tool by hand and only want the page:

```powershell
docker compose --profile otel -f otel/docker-compose.yml up
```

That compose page is http://127.0.0.1:18888. This command's page is the link in its window. Both want the trace port 18890, so do not run them together.

The other compose files are unchanged. `mcp/docker-compose.yml` still runs only the assistant tool. `demo/docker-compose.yml` is still the offline demo.

`scripts/start-local.sh` still starts the older database on port 5544, the one whose files live in `.pgdata`. This command's database files live in Docker, in a volume named `thebigideas-pgdata`. They are not the same files. Stop one before you start the other, because both want port 5544. Stopping one does not delete the other's files.

## How to stop it

Press Ctrl+C in the window where the command is running. The programs stop. The database files stay in the Docker volume `thebigideas-pgdata`. The next run uses those same files.

That is the stop. Leave the volume where it is.

## Azurite, if you want it later

Azurite is a local stand-in for Azure Storage. It is off unless you ask for it. It does not create an Azure account and it does not call Azure.

```powershell
dotnet run --project aspire/TheBigIdeas.AppHost -- TheBigIdeas:IncludeAzurite=true
```

Its files, when you turn it on, stay in a Docker volume named `thebigideas-azurite`. The image is pinned to Azurite 3.38.0. Nothing in the website uses it yet. It is there for later Functions work on this computer.

## The source checker

The source checker is in `tools/source-checker`. It came in with the current master. This command does not start it. It can be added as another program. It already expects a database on this machine at port 5544, which is the port this command publishes.

## Checks

The model of the stack, plus a run that starts Postgres and the assistant tool, is:

```powershell
dotnet test aspire/TheBigIdeas.AppHost.Tests/TheBigIdeas.AppHost.Tests.csproj -c Release --filter "Category!=FullSite"
```

That job is `.github/workflows/aspire-apphost.yml`. It does not boot the website. Next.js, npm install, and Payload are too slow, and too easy to fail on a fresh machine, to be the check on every push. A separate test does request the home page and expects 200. It is marked `Category=FullSite` and the workflow leaves it out. Run it yourself only when you mean to wait for the site:

```powershell
dotnet test aspire/TheBigIdeas.AppHost.Tests/TheBigIdeas.AppHost.Tests.csproj -c Release --filter "Category=FullSite"
```
