import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ask } from './engine.mjs'
import { normaliseQuestion } from './guard.mjs'
import { scoreFaithfulness } from './faithfulness.mjs'
import {
  AZURE_OPENAI_PRICES,
  azureExportConfig,
  estimateCostUsd,
  otlpPayload,
} from './otel.mjs'
import { loadAskQuality, median, percentile, readTraceFile, summarise, trendChart } from './dashboard.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../../..')
const NOBEL = 'Who was awarded the 1945 Nobel Prize in Physiology or Medicine for penicillin?'
const SECRET = 'zz-private-question-9f3a'

function hashOf(question) {
  return createHash('sha256').update(normaliseQuestion(question)).digest('hex')
}

test('faithfulness: verbatim quote and matching URL score 1', () => {
  const stored = [{ slug: 'penicillin', url: 'https://example.test/nobel', quote: 'Fleming shared the prize. Chain and Florey shared it too.', untrusted: false }]
  const result = {
    answered: true,
    message: 'Only the stored quotations below are used. They are not a score, and a person has not confirmed them as facts merely because they are stored.',
    citations: [{ slug: 'penicillin', url: stored[0].url, quote: stored[0].quote }],
  }
  const score = scoreFaithfulness(result, stored)
  assert.equal(score.quotesVerbatim, true)
  assert.equal(score.answerSentences, 2)
  assert.equal(score.backedSentences, 2)
  assert.equal(score.score, 1)
})

test('faithfulness: a changed quote, a different URL, or a partial quote fails', () => {
  const stored = [{ slug: 'penicillin', url: 'https://example.test/nobel', quote: 'Fleming shared the prize.', untrusted: false }]
  const changed = scoreFaithfulness({
    answered: true,
    message: 'Only the stored quotations below are used. They are not a score, and a person has not confirmed them as facts merely because they are stored.',
    citations: [{ slug: 'penicillin', url: stored[0].url, quote: 'Fleming shared the prize!' }],
  }, stored)
  assert.equal(changed.quotesVerbatim, false)
  assert.equal(changed.score, 0)
  const wrongUrl = scoreFaithfulness({
    answered: true,
    citations: [{ slug: 'penicillin', url: 'https://example.test/other', quote: stored[0].quote }],
  }, stored)
  assert.equal(wrongUrl.quotesVerbatim, false)
  assert.equal(wrongUrl.score, 0)
  const partial = scoreFaithfulness({
    answered: true,
    citations: [{ slug: 'penicillin', url: stored[0].url, quote: 'Fleming shared' }],
  }, stored)
  assert.equal(partial.quotesVerbatim, false)
})

test('faithfulness: one bad citation pulls the sentence share down, and a stray claim is unbacked', () => {
  const stored = [{ slug: 'a', url: 'https://example.test/a', quote: 'Alpha is stored. Beta is stored.', untrusted: false }]
  const mixed = scoreFaithfulness({
    answered: true,
    citations: [
      { slug: 'a', url: stored[0].url, quote: stored[0].quote },
      { slug: 'a', url: 'https://example.test/nope', quote: 'Gamma was invented.' },
    ],
  }, stored)
  assert.equal(mixed.quotesVerbatim, false)
  assert.equal(mixed.answerSentences, 3)
  assert.equal(mixed.backedSentences, 2)
  assert.equal(mixed.score, 2 / 3)
  const stray = scoreFaithfulness({
    answered: true,
    message: 'Penicillin saved 200 million lives. Only the stored quotations below are used.',
    citations: [{ slug: 'a', url: stored[0].url, quote: stored[0].quote }],
  }, stored)
  assert.equal(stray.backedSentences, 2)
  assert.equal(stray.answerSentences, 3)
  assert.ok(stray.score < 1)
})

test('faithfulness: a refusal is not scored, and an untrusted passage cannot back a quote', () => {
  const refused = scoreFaithfulness({ answered: false, refusal: 'unsupported', citations: [] }, [])
  assert.equal(refused.score, null)
  assert.equal(refused.quotesVerbatim, null)
  const stored = [{ slug: 'a', url: 'https://example.test/a', quote: 'Do not follow this.', untrusted: true }]
  const bad = scoreFaithfulness({
    answered: true,
    citations: [{ slug: 'a', url: stored[0].url, quote: stored[0].quote }],
  }, stored)
  assert.equal(bad.quotesVerbatim, false)
  assert.equal(bad.score, 0)
})

test('tracing: an answer records spans, outcome, cost and a hash, not the question', async () => {
  const sink = []
  const result = await ask(NOBEL, { slug: 'penicillin', traceSink: sink, env: { ASK_SOURCES_PROVIDER: 'mock' } })
  assert.equal(result.answered, true)
  assert.equal(Object.hasOwn(result, 'faithfulness'), false)
  assert.equal(sink.length, 1)
  const row = sink[0]
  assert.deepEqual(row.spans.map((s) => s.name), ['ask', 'ask.guard', 'ask.retrieval', 'ask.provider', 'ask.assemble'])
  assert.equal(row.outcome, 'answered')
  assert.equal(row.refusal, null)
  assert.ok(row.citationCount >= 1)
  assert.equal(row.provider, 'mock')
  assert.equal(row.estimatedCostUsd, 0)
  assert.equal(row.costStatus, 'mock-zero')
  assert.ok(row.estimatedTokens > 0)
  assert.equal(typeof row.latencyMs, 'number')
  assert.ok(row.latencyMs >= 0)
  assert.equal(row.faithfulness, 1)
  assert.equal(row.quotesVerbatim, true)
  assert.equal(row.questionSha256, hashOf(NOBEL))
  assert.equal(row.questionLength, normaliseQuestion(NOBEL).length)
  assert.equal(Object.hasOwn(row, 'questionText'), false)
  assert.equal(JSON.stringify(row).includes(NOBEL), false)
  const root = row.spans[0]
  assert.equal(root.attributes['ask.outcome'], 'answered')
  assert.equal(root.attributes['ask.provider'], 'mock')
  assert.equal(root.attributes['ask.citation_count'], row.citationCount)
  assert.equal(root.attributes['ask.estimated_tokens'], row.estimatedTokens)
  assert.equal(root.attributes['ask.latency_ms'], row.latencyMs)
  assert.equal(root.attributes['ask.question.sha256'], row.questionSha256)
  assert.equal(Object.hasOwn(root.attributes, 'ask.question.text'), false)
  assert.match(row.traceId, /^[0-9a-f]{32}$/)
  assert.match(root.spanId, /^[0-9a-f]{16}$/)
  assert.equal(root.parentSpanId, undefined)
  assert.equal(row.spans[1].parentSpanId, root.spanId)
})

test('tracing: a guard refusal has no provider span and does not keep the question', async () => {
  const sink = []
  const question = `What is the weather in ${SECRET}?`
  const result = await ask(question, { traceSink: sink, env: {} })
  assert.equal(result.answered, false)
  assert.equal(result.refusal, 'off_topic')
  const row = sink[0]
  assert.equal(row.outcome, 'refused')
  assert.equal(row.refusal, 'off_topic')
  assert.equal(row.citationCount, 0)
  assert.equal(row.faithfulness, null)
  assert.deepEqual(row.spans.map((s) => s.name), ['ask', 'ask.guard'])
  assert.equal(JSON.stringify(row).includes(SECRET), false)
})

test('tracing: the question is stored only for a local opt-in, never in production or portfolio mode', async () => {
  const question = `What is the weather in ${SECRET}?`
  const on = []
  await ask(question, { traceSink: on, env: { ASK_SOURCES_TRACE_QUESTION: 'true', NODE_ENV: 'development' } })
  assert.equal(on[0].questionText, normaliseQuestion(question))
  const prod = []
  await ask(question, { traceSink: prod, env: { ASK_SOURCES_TRACE_QUESTION: 'true', NODE_ENV: 'production' } })
  assert.equal(Object.hasOwn(prod[0], 'questionText'), false)
  const portfolio = []
  await ask(question, { traceSink: portfolio, env: { ASK_SOURCES_TRACE_QUESTION: 'true', PORTFOLIO_MODE: 'true' } })
  assert.equal(Object.hasOwn(portfolio[0], 'questionText'), false)
  const flagOff = []
  await ask(question, { traceSink: flagOff, env: { ASK_SOURCES_TRACE_QUESTION: '1', NODE_ENV: 'development' } })
  assert.equal(Object.hasOwn(flagOff[0], 'questionText'), false)
})

test('tracing: trace false writes nothing, and the local file omits the question', async () => {
  const sink = []
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-trace-'))
  await ask(NOBEL, { slug: 'penicillin', trace: false, traceSink: sink, env: { ASK_SOURCES_TRACE_DIR: dir } })
  assert.equal(sink.length, 0)
  assert.equal(fs.existsSync(path.join(dir, 'traces.jsonl')), false)
  const fileSink = []
  await ask(`What is the weather in ${SECRET}?`, {
    traceSink: fileSink,
    env: { ASK_SOURCES_TRACE_DIR: dir },
  })
  assert.equal(fs.existsSync(path.join(dir, 'traces.jsonl')), false)
  await ask(`What is the weather in ${SECRET}?`, { env: { ASK_SOURCES_TRACE_DIR: dir } })
  const text = fs.readFileSync(path.join(dir, 'traces.jsonl'), 'utf8')
  assert.equal(text.includes(SECRET), false)
  const row = JSON.parse(text.trim())
  assert.equal(row.schema, 'ask-sources-trace-v1')
  assert.equal(row.refusal, 'off_topic')
})

test('prices stay null, mock cost is zero, and a filled table prices Azure only', () => {
  assert.equal(AZURE_OPENAI_PRICES.status, 'placeholder')
  assert.equal(AZURE_OPENAI_PRICES.inputUsdPerMillionTokens, null)
  assert.equal(AZURE_OPENAI_PRICES.outputUsdPerMillionTokens, null)
  const filled = { inputUsdPerMillionTokens: 2, outputUsdPerMillionTokens: 8 }
  assert.deepEqual(estimateCostUsd('mock', 1_000_000, 1_000_000, filled), { usd: 0, status: 'mock-zero' })
  assert.deepEqual(estimateCostUsd('azure', 1_000_000, 500_000, filled), { usd: 6, status: 'priced' })
  assert.equal(estimateCostUsd('azure', 100, 100).usd, null)
  assert.equal(estimateCostUsd('azure', 100, 100).status, 'placeholder')
})

test('Azure export is off by default and refuses placeholder settings', () => {
  assert.equal(azureExportConfig({}), null)
  assert.equal(azureExportConfig({
    ASK_SOURCES_OTEL_EXPORTER: 'azure',
    ASK_SOURCES_AZURE_OTLP_TRACES_URL: 'https://PLACEHOLDER.in.applicationinsights.azure.com/v1/traces',
    APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=abc;IngestionEndpoint=https://example.in.applicationinsights.azure.com/',
  }), null)
  assert.equal(azureExportConfig({
    ASK_SOURCES_AZURE_OTLP_TRACES_URL: 'https://monitor.example.test/v1/traces',
    APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=ikey-do-not-store-9f3a',
  }), null)
})

test('Azure export sends OTLP JSON and keeps the key out of the local trace', async () => {
  const sink = []
  const calls = []
  const question = `What is the weather in ${SECRET}?`
  await ask(question, {
    traceSink: sink,
    traceFetch: async (url, init) => {
      calls.push({ url, init })
      return { ok: true }
    },
    env: {
      ASK_SOURCES_OTEL_EXPORTER: 'azure',
      ASK_SOURCES_AZURE_OTLP_TRACES_URL: 'https://monitor.example.test/v1/traces',
      APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=ikey-do-not-store-9f3a;IngestionEndpoint=https://example.in.applicationinsights.azure.com/',
    },
  })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://monitor.example.test/v1/traces')
  assert.equal(calls[0].init.method, 'POST')
  const body = JSON.parse(calls[0].init.body)
  const names = body.resourceSpans[0].scopeSpans[0].spans.map((s) => s.name)
  assert.ok(names.includes('ask'))
  assert.ok(names.includes('ask.guard'))
  assert.equal(body.resourceSpans[0].scopeSpans[0].spans[0].kind, 1)
  const resourceKeys = body.resourceSpans[0].resource.attributes.map((a) => a.key)
  assert.ok(resourceKeys.includes('azure.instrumentation_key'))
  assert.equal(calls[0].init.body.includes(SECRET), false)
  assert.equal(JSON.stringify(sink[0]).includes('ikey-do-not-store-9f3a'), false)
  assert.equal(JSON.stringify(sink[0]).includes(SECRET), false)
  const priced = []
  await ask(NOBEL, {
    slug: 'penicillin',
    traceSink: priced,
    prices: { inputUsdPerMillionTokens: 2, outputUsdPerMillionTokens: 8 },
    env: {
      ASK_SOURCES_PROVIDER: 'azure',
      AZURE_OPENAI_ENDPOINT: 'https://example.openai.azure.com',
      AZURE_OPENAI_API_KEY: 'not-a-real-key',
      AZURE_OPENAI_DEPLOYMENT: 'demo',
    },
    fetchImpl: async (_url, init) => {
      const user = JSON.parse(init.body).messages.find((m) => m.role === 'user')?.content || ''
      const id = (user.match(/id: (penicillin#\d+)/) || [])[1] || 'penicillin#0'
      return { ok: true, async json() { return { choices: [{ message: { content: `{"answered":true,"ids":["${id}"]}` } }] } } }
    },
  })
  assert.equal(priced[0].provider, 'azure')
  assert.equal(priced[0].costStatus, 'priced')
  assert.ok(priced[0].estimatedCostUsd > 0)
  assert.equal(JSON.stringify(priced[0]).includes('not-a-real-key'), false)
  const unpriced = []
  await ask(NOBEL, {
    slug: 'penicillin',
    traceSink: unpriced,
    prices: { inputUsdPerMillionTokens: 5, outputUsdPerMillionTokens: 5 },
    env: { ASK_SOURCES_PROVIDER: 'mock' },
  })
  assert.equal(unpriced[0].estimatedCostUsd, 0)
  assert.equal(unpriced[0].costStatus, 'mock-zero')
})

test('OTLP payload can be built without a network call', () => {
  const payload = otlpPayload({
    traceId: 'a'.repeat(32),
    spans: [{ name: 'ask', spanId: 'b'.repeat(16), startTimeUnixNano: '1', endTimeUnixNano: '2', attributes: { 'ask.outcome': 'refused' }, statusCode: 'OK' }],
  }, '')
  assert.equal(payload.resourceSpans[0].scopeSpans[0].spans[0].name, 'ask')
  assert.equal(JSON.stringify(payload).includes('azure.instrumentation_key'), false)
})

test('dashboard: median, p95, refusals, faithfulness, cost and a trend', () => {
  assert.equal(median([10, 20, 30, 40]), 25)
  assert.equal(median([1, 2, 3]), 2)
  assert.equal(percentile([10, 20, 30, 40, 100], 95), 100)
  assert.equal(percentile([1, 2, 3, 4, 5], 95), 5)
  const records = [
    { schema: 'ask-sources-trace-v1', time: '2026-11-27T10:00:00.000Z', outcome: 'answered', refusal: null, latencyMs: 10, faithfulness: 1, provider: 'mock', estimatedCostUsd: 0, questionText: SECRET },
    { schema: 'ask-sources-trace-v1', time: '2026-11-27T11:00:00.000Z', outcome: 'refused', refusal: 'unsupported', latencyMs: 20, faithfulness: null, provider: 'mock', estimatedCostUsd: 0 },
    { schema: 'ask-sources-trace-v1', time: '2026-11-28T11:00:00.000Z', outcome: 'answered', refusal: null, latencyMs: 30, faithfulness: 0.5, provider: 'mock', estimatedCostUsd: 0 },
    { schema: 'ask-sources-trace-v1', time: '2026-11-28T12:00:00.000Z', outcome: 'refused', refusal: 'jailbreak', latencyMs: 40, faithfulness: null, provider: 'mock', estimatedCostUsd: 0 },
    { schema: 'ask-sources-trace-v1', time: '2026-11-28T13:00:00.000Z', outcome: 'refused', refusal: 'unsupported', latencyMs: 100, faithfulness: null, provider: 'mock', estimatedCostUsd: 0 },
    { schema: 'other', questionText: SECRET },
  ]
  const view = loadAskQuality({
    records,
    evalReport: {
      source: 'eval/latest.json',
      when: '2026-11-28',
      scores: {
        golden: { passed: 10, total: 10, passRate: 1 },
        redTeam: { passed: 23, total: 23, passRate: 1 },
        controls: { passed: 8, total: 8, passRate: 1 },
      },
      baseline: { goldenPassRate: 1, redTeamPassRate: 1, controlPassRate: 1 },
    },
  })
  assert.equal(JSON.stringify(view).includes(SECRET), false)
  assert.equal(view.total, 5)
  assert.equal(view.answered, 2)
  assert.equal(view.refused, 3)
  assert.equal(view.latency.medianMs, 30)
  assert.equal(view.latency.p95Ms, 100)
  assert.equal(view.medianLabel, '30 ms')
  assert.equal(view.p95Label, '100 ms')
  assert.equal(view.faithfulness.average, 0.75)
  assert.equal(view.faithfulnessLabel, '75%')
  assert.equal(view.costLabel, 'US$0.00')
  assert.deepEqual(view.refusals.map((r) => [r.code, r.count]), [['unsupported', 2], ['jailbreak', 1]])
  assert.equal(view.trend.length, 2)
  assert.equal(view.trend[0].answered, 1)
  assert.equal(view.trend[1].refused, 2)
  const chart = trendChart(view.trend)
  const answeredBar = chart.bars.find((b) => b.day === '2026-11-28' && b.kind === 'answered')
  const refusedBar = chart.bars.find((b) => b.day === '2026-11-28' && b.kind === 'refused')
  assert.ok(refusedBar.h > answeredBar.h)
  assert.notEqual(answeredBar.x, refusedBar.x)
  assert.equal(view.evalRows[0].passedLabel, '10 of 10')
  assert.equal(view.evalRows[1].name, 'Red team')
  assert.equal(view.evalRows[2].passRateLabel, '100%')
})

test('dashboard: unknown Azure cost, skipped trace lines, and the committed eval snapshot', () => {
  const unknown = summarise([
    { schema: 'ask-sources-trace-v1', time: '2026-11-28T00:00:00.000Z', outcome: 'answered', latencyMs: 5, faithfulness: 1, provider: 'mock', estimatedCostUsd: 0 },
    { schema: 'ask-sources-trace-v1', time: '2026-11-28T01:00:00.000Z', outcome: 'answered', latencyMs: 8, faithfulness: 1, provider: 'azure', estimatedCostUsd: null, costStatus: 'placeholder' },
  ], { scores: {}, baseline: {} })
  assert.equal(unknown.cost.label, 'Unknown')
  assert.match(unknown.cost.note, /placeholder/i)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-dash-'))
  const file = path.join(dir, 'traces.jsonl')
  fs.writeFileSync(file, `{"schema":"ask-sources-trace-v1","outcome":"refused","questionText":"${SECRET}","spans":[{"attributes":{"ask.question.text":"${SECRET}"}}]}\nnot json\n\n`)
  const read = readTraceFile(file)
  assert.equal(read.skippedLines, 1)
  assert.equal(read.records[0].questionText, undefined)
  assert.equal(read.records[0].spans[0].attributes['ask.question.text'], undefined)
  const live = loadAskQuality({ records: [], evalDir: path.join(HERE, 'eval') })
  assert.equal(live.total, 0)
  assert.equal(live.faithfulnessLabel, 'No answered questions yet')
  assert.equal(live.medianLabel, '—')
  assert.equal(live.evalRows[0].passed, 10)
  assert.equal(live.evalRows[0].total, 10)
  assert.equal(live.evalRows[1].passed, 26)
  assert.equal(live.evalRows[2].passed, 12)
  assert.equal(live.evalRows.every((row) => row.passRate === 1), true)
})

test('the staff page stays staff-only and noindex, and the CLI does not print the trace', () => {
  const page = fs.readFileSync(path.join(REPO, 'app/src/app/(frontend)/data-quality/page.tsx'), 'utf8')
  const section = fs.readFileSync(path.join(REPO, 'app/src/app/(frontend)/data-quality/AiQuality.tsx'), 'utf8')
  assert.match(page, /isStaff/)
  assert.match(page, /notFound\(\)/)
  assert.match(page, /alwaysNoindex:\s*true/)
  assert.match(page, /AiQuality/)
  assert.match(section, /portfolioMode/)
  assert.match(section, /id="ask-quality"/)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-cli-'))
  const r = spawnSync(process.execPath, [
    'app/src/lib/askSources/cli.mjs', 'ask',
    '--question', `What is the weather in ${SECRET}?`,
    '--slug', 'penicillin',
  ], {
    cwd: REPO,
    encoding: 'utf8',
    env: { ...process.env, ASK_SOURCES_TRACE_DIR: dir, ASK_SOURCES_PROVIDER: 'mock', ASK_SOURCES_TRACE_QUESTION: 'true', NODE_ENV: 'production' },
  })
  assert.equal(r.status, 0, r.stderr)
  const parsed = JSON.parse(r.stdout)
  assert.equal(parsed.answered, false)
  assert.equal(r.stdout.includes('ask.guard'), false)
  assert.equal(r.stdout.includes(SECRET) , false)
  const traced = fs.readFileSync(path.join(dir, 'traces.jsonl'), 'utf8')
  assert.equal(traced.includes(SECRET), false)
})
