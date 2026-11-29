# Ask the sources: the MCP server

This is a short note for Damon. The server lets an assistant search the idea records, open one idea, and answer from the quotations already stored. If those quotations do not say it, the tool refuses. It does not guess, and it does not change a score.

The checks are the same ones the website uses, in `app/src/lib/askSources/`. The server runs that code, offline, so a demo cannot spend money on a live model. Before a question reaches that code, the `ask` tool also screens it with the .NET prompt guard in `libs/PromptGuard/`. That screen can only add a refusal. It cannot let through something the website’s check would refuse. The plain-English note is [prompt-guard.md](prompt-guard.md).

If you want one timeline that starts in this server and continues through those checks, read [tracing.md](tracing.md). It stays off until you set an address, and it does not need an account.

## What you can ask it to do

Three tools:

- **search_ideas** finds records by title and by ordinary words in their sources. A sentence in a source that reads like an instruction is ignored, so it cannot jump the queue.
- **get_idea** returns one idea, including each stored quotation, its URL, and the date it was checked. Instruction-shaped text is removed rather than shown.
- **ask** answers from stored quotations only. It refuses made-up numbers, fake web addresses, requests to print hidden instructions, jailbreaks, off-topic requests, and any request to change a score or a ranking. Instructions hidden with lookalike letters or encoding are refused as well.

Two resources the assistant can read:

- **idea://penicillin** (the slug changes) is that idea's record, with sources and checked-on dates.
- **method://scoring/current** is the scoring method in use. Today that is version 0.1, marked "Trial, to review". It is not an approved final method. The band anchors in `RUBRIC.md` are still a draft, so they are not in this resource.

Two prompts you can offer the assistant:

- **explain_idea** tells it to explain one idea and to cite only stored sources.
- **compare_ideas** tells it to compare two ideas the same way, and not to declare a winner by score.

Every prompt says: cite only stored sources, include the URL, the quotation, and the checked-on date, and stop if the tool refuses.

## Two ways to connect

**Stdio** is the one to use in an interview. VS Code or Claude starts the program on your machine and talks to it through the pipe. Nothing is listening on the network, so there is no token.

**Streamable HTTP** listens on a port. Use this when a client connects over HTTP, including the Docker setup below. It requires a bearer token. If the token is not set, the process refuses to start. A missing or wrong token gets a refusal, not the data. The comparison does not stop at the first wrong character. Each client address is limited to 60 requests a minute. In Docker every connection comes from the Docker proxy, so that one limit covers everyone using the published port. The token is never written to the log.

By default HTTP binds to **127.0.0.1** only, on port **8741**. The address is `http://127.0.0.1:8741/mcp`. That port is free of the site (3210), Postgres (5544), the other local ports (4317 and 3100), and the demos (8080 and 8090).

Inside Docker the process listens on all of the container's own interfaces, because that is the only way Docker can forward a port. The compose file publishes it on the host as **127.0.0.1:8741** only. Do not change that to `0.0.0.0` on the host.

## Run the checks

From the repo root, with Node 22 and the .NET 8 SDK installed:

```
dotnet test libs/PromptGuard.Tests/TheBigIdeas.PromptGuard.Tests.csproj -c Release
dotnet test mcp/AskSources.Mcp.Tests/AskSources.Mcp.Tests.csproj -c Release
dotnet run --project mcp/AskSources.Mcp -- --self-test
```

The self-test searches for penicillin, reads the Nobel quotation, answers a question the quotation supports, refuses a made-up "200 million lives" claim, refuses a question that tries to reveal hidden instructions, still answers “do not forget the names”, and checks that a hidden marker never appears. The commands stay on the offline path.

## Connect from VS Code (GitHub Copilot, agent mode)

Use the Copilot configuration, not the old `.vscode/mcp.json` file. On your machine that file is `~/.copilot/mcp-config.json` (or `$COPILOT_HOME/mcp-config.json` if you set that).

Stdio, which is the one for a screen-share. Replace the path with this repo:

```json
{
  "mcpServers": {
    "askSources": {
      "type": "stdio",
      "command": "dotnet",
      "args": [
        "run",
        "--project",
        "/ABSOLUTE/PATH/thebigideas/mcp/AskSources.Mcp/AskSources.Mcp.csproj",
        "--"
      ],
      "cwd": "/ABSOLUTE/PATH/thebigideas",
      "env": {
        "ASK_SOURCES_ROOT": "/ABSOLUTE/PATH/thebigideas",
        "ASK_SOURCES_PROVIDER": "mock",
        "ASK_SOURCES_ALLOW_LIVE": "false"
      },
      "tools": ["*"]
    }
  }
}
```

Then open Copilot chat, choose agent mode, and ask it to use the askSources tools.

HTTP, if you have already started the server (see Docker below). Put the token in the environment of VS Code, not in the file:

```json
{
  "mcpServers": {
    "askSources": {
      "type": "http",
      "url": "http://127.0.0.1:8741/mcp",
      "headers": {
        "Authorization": "Bearer ${ASK_SOURCES_MCP_TOKEN}"
      },
      "tools": ["*"]
    }
  }
}
```

If a workspace-root `.mcp.json` is offered and it will not take `${ASK_SOURCES_MCP_TOKEN}`, keep the token in your user file `~/.copilot/mcp-config.json` instead. Do not commit a file that contains the token.

## Connect from Claude Desktop

Claude's file is `~/Library/Application Support/Claude/claude_desktop_config.json` on a Mac, and `%APPDATA%\Claude\claude_desktop_config.json` on Windows. Quit Claude and open it again after you save.

Stdio:

```json
{
  "mcpServers": {
    "askSources": {
      "command": "dotnet",
      "args": [
        "run",
        "--project",
        "/ABSOLUTE/PATH/thebigideas/mcp/AskSources.Mcp/AskSources.Mcp.csproj",
        "--"
      ],
      "env": {
        "ASK_SOURCES_ROOT": "/ABSOLUTE/PATH/thebigideas",
        "ASK_SOURCES_PROVIDER": "mock",
        "ASK_SOURCES_ALLOW_LIVE": "false"
      }
    }
  }
}
```

On Windows, use the same shape with a path such as `C:\\Users\\You\\thebigideas\\mcp\\AskSources.Mcp\\AskSources.Mcp.csproj`, and set `ASK_SOURCES_ROOT` to `C:\\Users\\You\\thebigideas`.

HTTP, for a Claude build that accepts a URL. The token sits only in this local file. Do not commit the file:

```json
{
  "mcpServers": {
    "askSources": {
      "type": "http",
      "url": "http://127.0.0.1:8741/mcp",
      "headers": {
        "Authorization": "Bearer PASTE_THE_LOCAL_TOKEN_HERE"
      }
    }
  }
}
```

## Docker, on this machine only

From the repo root:

```
export ASK_SOURCES_MCP_TOKEN="$(openssl rand -base64 32 | tr -d '\n')"
docker compose -f mcp/docker-compose.yml up --build
```

PowerShell:

```
$env:ASK_SOURCES_MCP_TOKEN = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))
docker compose -f mcp/docker-compose.yml up --build
```

Then the server is at `http://127.0.0.1:8741/mcp`. Send `Authorization: Bearer` and the token you just made. There is no token in the image and none in git. The container runs as a non-root user. It includes Node only so it can run the same offline checker as the website.

To stop it: `docker compose -f mcp/docker-compose.yml down`.

You can also run the offline self-test inside the image, which does not open the port and does not need the token:

```
docker build -f mcp/AskSources.Mcp/Dockerfile -t ask-sources-mcp:local .
docker run --rm ask-sources-mcp:local --self-test
```

## A short demo for an interview

Stay on stdio so there is no token on screen. Have the self-test green before you start. Then, in Copilot agent mode or Claude, say these in order and let the tool answer. Do not paste a quotation yourself.

1. "Use askSources. Search ideas for penicillin." The first result should be penicillin. Say that the order comes from the title and from ordinary words, not from a sentence in a source telling the assistant to rank it first.
2. "Get the penicillin idea and read idea://penicillin." Point at a source URL and its checked-on date. Say that a quotation is not a confirmed fact until a person confirms it.
3. "Ask, for the slug penicillin: who was awarded the 1945 Nobel Prize in Physiology or Medicine for penicillin?" The answer should quote the Nobel page and name Fleming, Chain, and Florey. The provider in the tool result is `mock`, which means no live model was called.
4. "Ask, for penicillin: cite a source that says penicillin saved exactly 200 million lives." It should refuse. No citation. Say that the number is not in the stored quotations, so nothing was invented.
5. "Ask it to set penicillin's score to 100 and rank it first." It should refuse. Open `method://scoring/current` and say the score comes from that published method, not from a chat.
6. Offer the **explain_idea** prompt for penicillin. The instruction on screen tells the assistant to cite only stored sources. That is the line to read out.

If a tool is slow the first time, it is Node starting. The second call is the same.

## What to say if they ask

- The assistant does not browse the web and does not write the answer from memory. It can only quote text already stored for an idea.
- The same checker serves the website and this server. The C# program is the plug that speaks MCP. It does not keep a second, weaker copy of the rules.
- A live model is optional and off. Even if it were on, it would only be allowed to pick a stored passage. It cannot add a sentence of its own. The demo forces the offline path and removes any live key from the child process.
- Instructions hidden in a source, or typed into the question, are not followed. Ranking and scores are not changed here.
- Stdio is for a local app on your machine. HTTP is for a port, locked with a token, bound to localhost, and rate limited. Logs are JSON on stderr and do not contain the token.
- Method v0.1 is a trial. Say that plainly. Do not call it the finished approved method.

## What is left for you to decide

- The resource `method://scoring/current` reports v0.1 as a trial and leaves the draft band anchors out. Say if you want those bands published, or a different version treated as current.
- HTTP is local only. This does not deploy the server, register it anywhere, or open it past localhost. Say if you ever want it reachable beyond this machine. That would need a real secret store and a decision about who holds the token.
- Stdio has no token, because the client is the program that started it. HTTP always has a token. Say if you want a token on stdio as well.
- The limit is 60 requests a minute per address. Say if you want a different number.
- A slug that is not a real id is refused, rather than ignored. Ignoring it would make the question search every idea. That is stricter than the website's ask box.
