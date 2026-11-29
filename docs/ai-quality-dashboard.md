# Ask the sources: the quality dashboard

This note is for Damon. It says what each number on the staff data-quality page means, how to turn on Azure later, and a few lines you can use in an interview.

The page is `/data-quality`. It was already staff-only. Non-staff still get a 404. `noindex` is still on. Portfolio mode does not publish the page and does not turn the public site into a place where questions are stored.

The code lives in `app/src/lib/askSources/`. The page section is `app/src/app/(frontend)/data-quality/AiQuality.tsx`.

## What gets recorded

Every call to Ask the sources is traced. There is a span for the whole request, and further spans only for the steps that actually ran:

- **Guard.** Did the question get refused before any quotation was considered (empty, jailbreak, off topic, and the other fixed reasons)?
- **Retrieval.** Which stored passages were in scope, and did any of them support an answer?
- **Provider.** The offline chooser, or the optional Azure call that is only allowed to pick passage ids. The offline chooser is marked `mock`.
- **Faithfulness.** A step of its own. Refusals are recorded and are not scored.
- **Assembly.** The quotations shown.
- **Refusal.** Present when the tool declines. The label is the reason code, not the question.

A question that is refused at the guard does not pretend a model was called.

The trace stores:

- whether it was **answered** or **refused**, and the refusal code when it was refused
- how many citations were returned
- how long it took
- which provider ran (`mock` or `azure`)
- a rough token estimate, and an estimated cost
- a SHA-256 hash of the normalised question, and that question’s length

It does **not** store the question. The hash is not a secret: anyone who already has the question can check it matches. It is there so you can count repeats without keeping a list of what people typed. The staff page never prints a question. If a development trace line included the text, that text is removed before the page is built.

There is an opt-in for a local machine only. Set `ASK_SOURCES_TRACE_QUESTION=true` when you are developing. It is ignored when `NODE_ENV` is `production`, and it is ignored when portfolio mode is on. Leave it unset.

The usual trace file is `app/.ask-traces/traces.jsonl`. Git ignores that folder. Delete the file when you want a clean dashboard. Nothing is sent anywhere unless you turn Azure Monitor on, below.

The bars on this page are not the same thing as the timeline viewer. That viewer is a separate program on your own computer, described in [tracing.md](tracing.md). It is off unless you start it. The question is never written on a timeline step. This page can still be fed by the local file.

Tokens are estimated as about four characters to a token. That is a sketch, not the tokenizer Azure bills you with.

## What each number means

The section sits at the top of Data quality.

**Questions traced.** How many ask requests are in the local file (the latest 5,000 if the file is longer).

**Answered.** The tool returned one or more stored quotations.

**Refused.** The tool declined. The table under it splits those by reason. The code is the same one the engine returns (`unsupported`, `jailbreak`, `prompt_leak`, and the rest). A refusal is a success when the quotations do not say the thing, or when the question is an attack. It is not a crash.

**Median time.** Sort the traced requests by how long they took. The median is the middle one. If there is an even number, it is the average of the two in the middle. Half the requests were faster than this, half were slower.

**95th percentile time.** Sort them the same way. Take the position at 95 percent, counting from the start and rounding up (`ceil(0.95 × count)`). Ninety-five percent of requests were at least this fast. One slow call moves this number and barely moves the median. That is the point of showing both.

**Faithfulness.** For an answered question, two checks run.

1. Every quoted passage must appear **verbatim** in the stored sources, and the URL on the citation must be the same string as the stored URL. A shortened quote, a rewritten word, or a different URL fails.
2. The score is the share of answer sentences that sit inside one of those verified quotations. “Fleming shared the prize. Chain did too.” is two sentences. If both are inside a citation that passed the verbatim check, the score is 100 percent. If the answer also contains a sentence that is not in any verified quotation, that sentence counts against it.

The fixed disclaimer (“Only the stored quotations below are used…”) is not scored. It is not a claim from a source. Refusals are not scored, because there is no answer. The average on the page is the mean of the answered scores only.

A passage that was set aside because it looked like an instruction cannot back a quote.

**Estimated cost.** Offline calls are US$0.00. They do not call Azure. Azure calls use the price table in `app/src/lib/askSources/otel.mjs`. Both prices are **null on purpose**. They are not a guess. Until you copy the official prices in, any live-model call makes the total **Unknown** rather than a made-up dollar figure. This number is not an invoice.

**Trend.** One pair of bars per day in the file, up to 14 days. Solid bars are answered. Hatched bars are refused. The colour is not the only cue: the legend says which is which, and the table under the chart has the same counts. The chart is hidden from screen readers so the table is read once.

**Eval gate.** Golden set, red team, and controls, from `app/src/lib/askSources/eval/latest.json`, with the floors from `eval/baseline.json`. These are the committed test scores, not live traffic. CI fails if a red-team case or a control fails, or if a pass rate drops below the floor. Controls are ordinary questions the quotations do support. A control is also counted inside the golden set or the red-team set, which is how the gate has always counted them.

The first run, before the grounding fixes, was worse. That history is still in `eval/first-run.json` (golden 9/10, red-team 12/14, controls 7/7). The snapshot on the dashboard is the later green run.

## How to switch Azure on later

Do this only when you mean to. This repo does not call Azure for traces, and it does not call the live model, until you set the variables. Placeholders are in `app/.env.example`. Do not commit a real key. Do not put a key in git.

**Live model (optional, already how Ask the sources works).** Leave it unset for the demo. When you want it:

- `ASK_SOURCES_PROVIDER=azure`
- `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`
- In portfolio mode it stays offline unless `ASK_SOURCES_ALLOW_LIVE` is also exactly `true`

The model may only return passage ids. The page still prints the stored quotation. If the ids do not match, the answer is dropped.

**Prices, before you trust the cost number.** Open the official Azure OpenAI pricing page and copy the input and output price per million tokens for the model behind your deployment:

https://azure.microsoft.com/pricing/details/cognitive-services/openai-service/

Put those two numbers in `AZURE_OPENAI_PRICES` in `app/src/lib/askSources/otel.mjs`. Change `status` from `placeholder` when you do. Until both are real numbers, Azure rows stay “Unknown”. Offline rows stay zero either way. The unit test checks the committed prices are still null, so filling them in means updating that test on purpose.

**Application Insights / Azure Monitor.** Off by default. Traces stay in the local file, which is what the dashboard reads. To also send them:

- `ASK_SOURCES_OTEL_EXPORTER=azure`
- `APPLICATIONINSIGHTS_CONNECTION_STRING` — the connection string from the Azure portal, including the instrumentation key
- `ASK_SOURCES_AZURE_OTLP_TRACES_URL` — the OpenTelemetry traces URL Azure gives you

The example values contain the word `PLACEHOLDER`. The exporter will not call a URL or a connection string that still looks like a placeholder, and it will not call anything that is not `https`. It posts OTLP JSON (the same span shape OpenTelemetry uses). The instrumentation key is added only on that outbound copy. It is not written into the local file.

If Azure’s own header or path does not match what you pasted, the send fails and the person asking the question still gets their answer or their refusal. The local file is written first. This build does not add the official Azure SDK, because the eval gate has to run with `node` alone and the other open pull requests already change `package.json`.

Set `ASK_SOURCES_TRACE_LOCAL=false` only if you want to stop writing the local file. The dashboard would then have nothing to show until you point it at a file again.

## Checks

From the repo root, with no install:

```
node --test app/src/lib/askSources/quality.test.mjs
node app/src/lib/askSources/eval/run.mjs
```

The first covers tracing, the faithfulness scorer, and the dashboard figures. The second is the existing golden-set and red-team gate. The eval does not write traces, so the test questions do not fill the dashboard.

`cd app && npm test` runs the same quality file once dependencies are installed, and it still runs the gate.

When the case list changes and the gate is green, replace `eval/latest.json` with the new passed/total figures. CI does not rewrite that file.

## Interview lines

You can say this in your own words:

We answer only from quotations already stored for an idea. If those quotations do not say it, we refuse. We do not let the model write the sentence the visitor sees. When a live model is on, it may only pick passage ids, and we still check those ids against the file.

We trace every request in the OpenTelemetry span shape: guard, retrieval, provider, assembly. We record the outcome, the refusal code, the citation count, the latency, the provider, a token estimate and a cost estimate. We do not record the question. We keep a hash and a length. A switch can keep the text on a development machine, and that switch does nothing in production.

Faithfulness is a check, not a vibe. The quote has to be verbatim and the URL has to match. The score is the share of sentences that sit inside those quotes. A made-up sentence, or a quote we cannot find in the file, pulls the score down. Refusals are not averaged in, because a refusal is not an answer.

Cost for the offline path is zero, because there is no call. We did not invent an Azure price. The table is blank until someone copies the official figure, and the dashboard says Unknown rather than show a fake total.

The numbers sit on the staff data-quality page, which already 404s for everyone else, and noindex stays on. The attack set still has to pass in CI: golden questions, red-team attacks, and harmless controls that must be answered.

## Decisions still open

These are yours, not guesses baked into the code:

1. Copy the two Azure OpenAI prices from the official page when you want estimated cost to include live calls. Until then the total stays Unknown if any Azure call is in the file.
2. Paste a real Application Insights connection string and the traces URL when you want traces to leave the machine. Until then they stay in `app/.ask-traces/`.
3. Say how long the local trace file should be kept. Deleting it clears the dashboard. There is no retention job yet.
4. Leave question text off. Turn the local flag on only while you are debugging on your own machine.
