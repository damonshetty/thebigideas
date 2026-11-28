# Seeing one question move through Ask the sources

This note is for Damon. It is about a timeline you can open on your own computer. It shows the steps one question took. It does not replace the staff numbers on the data-quality page. Those numbers still come from a file on the machine. This timeline is a different screen.

Nothing here needs an account. Nothing is sent to Azure, or to any other company. There is no key to paste. If you never turn this on, the site and the assistant tool work exactly as they do today.

## What you are looking at

A **trace** is the timeline of one question. Each **step** on that timeline is a short named piece of work. The steps share one id, so they line up even when two programs did the work: the website, and the assistant tool (the MCP server).

The viewer is the .NET Aspire dashboard, running in Docker on this computer. The page is only on your machine, at `http://127.0.0.1:18888`.

## Turn it on

You need Docker. From the repo folder:

```bash
docker compose --profile otel -f otel/docker-compose.yml up
```

Leave that window open. Then, in another window, tell the program where to send the timeline. These two lines are not secrets:

```bash
export OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:18890
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

On PowerShell:

```powershell
$env:OTEL_EXPORTER_OTLP_ENDPOINT = "http://127.0.0.1:18890"
$env:OTEL_EXPORTER_OTLP_PROTOCOL = "http/protobuf"
```

Start the site from that same window, or start the assistant tool from it:

```bash
dotnet run --project mcp/AskSources.Mcp
```

Ask one question. On the site that is the Ask the sources page. For the assistant tool, ask it to use the `ask` tool.

Open `http://127.0.0.1:18888`. Choose **Traces**. You should see one row. Open it. The steps are nested: the assistant tool on the outside, and the checks inside it, when the question came from the tool. A question from the website has the same inner steps, without the tool wrapped around them.

Then choose **Metrics**. That page is the counts: how long questions took, how often they were refused, and a rough token count.

Port 4317 is not used. This repo already leaves that port for something else.

You can also start the website, the database, the assistant tool, and this timeline together. That command is in [aspire-apphost.md](aspire-apphost.md). It sets the collector address for you. The compose file on this page is still the way to open only the timeline, when you start the programs yourself. Do not run both at once. They both listen for traces on port 18890.

## What the pictures show

The first picture is one trace. The outer step is the assistant tool. The inner steps are the checks in the shared code. The question itself is not on the screen. The yellow strip at the top is the dashboard saying this page has no password. That is acceptable only because the page is on this computer. Do not open those ports to the network.

![One trace: the assistant tool wraps the ask, the checks, the mock model, the faithfulness check, and the refusal.](tracing/trace.png)

The second picture is the counts. The cost row is labelled MOCK. The words on that row say it is not a bill.

![Metrics for latency, requests, refusals, token estimates, and a mock cost that is not a bill.](tracing/metrics.png)

If the pictures in this folder are missing, the two pages are still the ones named above. Traces is the timeline. Metrics is the counts.

## What each step is called

You will see these names. They are short on purpose.

| Name | What it is |
| --- | --- |
| `mcp.tool.ask` | The assistant asked the tool. `search_ideas` and `get_idea` have the same shape. |
| `ask` | The question arrived. `ask.surface` says where from: `next` is the website, `mcp` is the assistant tool, `cli` is the command. |
| `ask.guard` | The early checks. Empty, off topic, a jailbreak, a request to change a score, and the other fixed reasons. |
| `ask.retrieval` | Which stored passages were in scope, and whether any of them could support an answer. |
| `ask.provider` | The model step. Offline, `model.kind` is `mock`. That step does not call a live model. |
| `ask.faithfulness` | The check that a quotation was copied exactly and that the page address matches. A refusal is not scored. The step says `refused` instead. |
| `ask.refusal` | The tool declined. The label is a short reason code, such as `off_topic` or `unsupported`. |
| `ask.assemble` | The quotations that were shown, on an answer. |

When the assistant tool calls `ask`, its step is the parent. The Node steps hang under it. That is one timeline, not two. The link between them is a line of ids called `traceparent`. It does not contain the question.

## What we do not record

The question is not written on a step. A name, an email address, and the text of the question are not step labels.

Each step can carry:

- how long the question was, after it is tidied up
- a SHA-256 hash of that tidied question

A hash is a fingerprint. If the same question is asked again, the fingerprint matches, so you can count repeats. You cannot read the question back out of the fingerprint. Someone who already has the question can check that the fingerprint matches. That is the point: we do not keep a list of what people typed.

The website step records the path `/ask` and not the part of the address that holds the question.

The same rule is why the hash is not used as a metrics label. A metrics label is repeated on every count. A fingerprint would make a new series for every question and swamp the page. The fingerprint stays on the timeline step. The counts stay coarse: answered or refused, mock or estimate, input or output.

A local file used by the staff page can still keep the question text if you set `ASK_SOURCES_TRACE_QUESTION=true` while developing. That switch does nothing in production and nothing in portfolio mode. Even then, the text is not copied onto a step, and it is not sent to this dashboard.

## What the numbers mean

**Latency** is how long that question took, in milliseconds. The timeline has it per step. The metrics page has it as `ask.latency` for the checks, and `ask.mcp.latency` for the assistant tool.

**Refusal rate** is refusals divided by questions. You will see two counts:

- `ask.requests` and `ask.refusals` for the checks
- `ask.mcp.calls` and `ask.mcp.refusals` for the assistant tool

If you see 2 refusals and 10 questions, the rate is 2 in 10. A refusal is a finished check. It is not a crash. The reason code is a fixed word, not the question.

**Tokens** are a rough size, about four characters to a token. They are not the tokenizer a model company would bill you with. `token.direction` is `input` or `output`.

**Cost** is labelled so it cannot be read as a bill.

- **MOCK** means the offline path. No model was called. The amount is zero. The assistant tool always forces this path, so its label is MOCK.
- **ESTIMATE** means a rough figure for a live model, if that switch is on later. It is not an invoice. The price table in the repo is still blank on purpose, so a live call does not invent a dollar amount. You will see the token count and the word ESTIMATE, and you will not see a made-up price.

The metrics description on the cost row starts with the words **NOT A BILL**. The timeline step carries `ask.cost_label` of `MOCK` or `ESTIMATE`, and `ask.cost_note` of `not-a-bill`.

## It stays off, and a missing viewer does not break the answer

Tracing is off until `OTEL_EXPORTER_OTLP_ENDPOINT` is set to a machine you control. A public address is ignored. An Azure address is ignored. A URL with a password in it is ignored.

If the address is set and the dashboard is not running, the person still gets their answer or their refusal. The send is attempted, it fails quickly, and it is thrown away.

To turn the send off again, unset the address, or set either of these, and start the program again:

```bash
export OTEL_SDK_DISABLED=true
```

```bash
export ASK_SOURCES_OTEL=false
```

Stop the viewer with:

```bash
docker compose --profile otel -f otel/docker-compose.yml down
```

If you started the whole stack with the AppHost instead, stop that window with Ctrl+C. That leaves the database files in place. The detail is in [aspire-apphost.md](aspire-apphost.md).

If the assistant tool itself is running in Docker, point it at the host rather than at `127.0.0.1` inside the container:

```bash
export OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:18890
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
docker compose -f mcp/docker-compose.yml up --build
```

You still set the token the MCP compose file already requires. Do not write the token into a file that is committed.

## Checks

From the repo root. No install for the first. The .NET SDK for the second.

```bash
node --test app/src/lib/askSources/quality.test.mjs
dotnet test mcp/AskSources.Mcp.Tests/AskSources.Mcp.Tests.csproj -c Release
```

Those checks look for the step names, for the hash and the length, for the MOCK label, and for the question text being absent. They also check that nothing is posted when the address is unset, when tracing is switched off, and when the parent says the timeline should not be kept.

## Reuse this pattern

This is the part to copy into Best on the Planet. The idea is the same even if the folder names change. Keep it small. Do not add a cloud account.

1. **One place owns the steps.** In this repo that is `app/src/lib/askSources/otel.mjs`. It does not import a package, so the safety tests still run with `node` alone. Each step has a name, a start, an end, and a few labels. Copy that shape: a root step for the request, and a child step for each check you care about (search, the model call, the refusal).

2. **Never put the question on a step.** Store the length and a SHA-256 of the tidied text. Do not store the raw text, an email, or a name. Do not put the fingerprint on a metric label, or every distinct question becomes its own series. When you post the timeline, drop any label whose value is long free text, so a later edit cannot leak the question by accident.

3. **Off until an address is set.** Read `OTEL_EXPORTER_OTLP_ENDPOINT`. If it is missing, do nothing. If it points at a public host or at Azure, do nothing. If the send fails, ignore the failure and return the real answer. Honour `OTEL_SDK_DISABLED=true` as an off switch. The program must work when no collector is running.

4. **Pass the parent id, not the question, into the next program.** The .NET side is `mcp/AskSources.Mcp/Telemetry.cs`. The tool step is the parent. `ApplyChildTrace` writes the W3C `traceparent` header into the child process. That header is version, trace id, span id, and a flag. The child (`startAskTrace` in the Node file) reads it and hangs its root step under that parent. One timeline, two programs. Do not copy the question into an environment variable for this.

5. **Count three things, and label money.** Latency, a refusal count you can divide by the request count, and a token estimate. Any dollar figure is `MOCK` (offline, zero, no call) or `ESTIMATE` (a rough figure, not an invoice). Put `NOT A BILL` in the metric description. Do not present either number as a charge.

6. **Show it in the Aspire dashboard container.** `otel/docker-compose.yml` is the optional `otel` profile. The image is `mcr.microsoft.com/aspire/dashboard`. Bind the page and the intake port to `127.0.0.1`. No API key. The intake on this machine is `http://127.0.0.1:18890`, and the page is `http://127.0.0.1:18888`. Node posts OTLP JSON. .NET posts OTLP protobuf over HTTP to the same port. The dashboard accepts both.

7. **Test the three promises.** The step names are present. A known question string is absent from every step label and from the posted body. With the address unset, or with the off switch set, the sender is not called and the answer is unchanged.

Best on the Planet can keep its own service name (`service.namespace` here is `thebigideas`, and the Node service is `the-big-ideas-ask-sources`). Change those two strings. Leave the rest of the shape.
