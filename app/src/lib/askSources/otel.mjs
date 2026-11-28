/**
 * OpenTelemetry-shaped tracing for one Ask-the-sources request.
 * The eval gate runs with node alone, so this file does not import an SDK.
 * Each span still follows the OTLP trace model: trace id, span id, parent,
 * name, start and end in Unix nanoseconds, attributes, and status.
 * The Azure path posts that OTLP JSON. It is off unless the env vars say so.
 * The question text is not an attribute unless a local-dev flag is on.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { normaliseQuestion } from './guard.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

/**
 * Prices are per million tokens, US dollars.
 * Both numbers are intentionally null. They are not a guess.
 * Copy the input and output prices for the deployed model from the official
 * Azure OpenAI pricing page before treating estimated cost as a figure:
 * https://azure.microsoft.com/pricing/details/cognitive-services/openai-service/
 */
export const AZURE_OPENAI_PRICES = {
  status: 'placeholder',
  note: 'Not a price. Leave the two amounts null until they are copied from the official Azure OpenAI pricing page for the deployed model.',
  source: 'https://azure.microsoft.com/pricing/details/cognitive-services/openai-service/',
  currency: 'USD',
  inputUsdPerMillionTokens: null,
  outputUsdPerMillionTokens: null,
}

const NOOP_SPAN = {
  set() { return this },
  end() {},
}

export function estimateTokens(text) {
  const chars = String(text ?? '').length
  if (!chars) return 0
  // A rough stand-in: about four characters to a token. Not a tokenizer and not a bill.
  return Math.ceil(chars / 4)
}

export function estimateCostUsd(provider, inputTokens, outputTokens, prices = AZURE_OPENAI_PRICES) {
  if (provider !== 'azure') return { usd: 0, status: 'mock-zero' }
  const input = prices?.inputUsdPerMillionTokens
  const output = prices?.outputUsdPerMillionTokens
  if (typeof input !== 'number' || typeof output !== 'number') return { usd: null, status: 'placeholder' }
  const usd = ((Number(inputTokens) || 0) * input + (Number(outputTokens) || 0) * output) / 1_000_000
  return { usd, status: 'priced' }
}

export function questionPrivacy(question, env = {}) {
  const normalised = normaliseQuestion(question)
  const questionSha256 = createHash('sha256').update(normalised).digest('hex')
  const allow = String(env.ASK_SOURCES_TRACE_QUESTION || '').toLowerCase() === 'true'
    && env.NODE_ENV !== 'production'
    && env.PORTFOLIO_MODE !== 'true'
  return {
    questionSha256,
    questionLength: normalised.length,
    ...(allow ? { questionText: normalised } : {}),
  }
}

export function defaultTraceFile(env = process.env) {
  if (env && env.ASK_SOURCES_TRACE_DIR) return path.join(env.ASK_SOURCES_TRACE_DIR, 'traces.jsonl')
  return path.resolve(HERE, '../../../.ask-traces/traces.jsonl')
}

function hex(bytes) {
  return randomBytes(bytes).toString('hex')
}

const timeOriginHr = process.hrtime.bigint()
const timeOriginUnixNano = BigInt(Date.now()) * 1_000_000n

function unixNano() {
  return timeOriginUnixNano + (process.hrtime.bigint() - timeOriginHr)
}

export function startAskTrace(question, opts = {}) {
  const env = opts.env || process.env
  const trace = {
    traceId: hex(16),
    startedMs: Date.now(),
    env,
    opts,
    privacy: questionPrivacy(question, env),
    spans: [],
    committed: false,
  }
  trace.root = openSpan(trace, 'ask', null)
  trace.start = (name) => openSpan(trace, name, trace.root.spanId)
  return trace
}

function openSpan(trace, name, parentSpanId) {
  const span = {
    name,
    spanId: hex(8),
    parentSpanId: parentSpanId || '',
    startedNano: unixNano(),
    ended: false,
    attributes: {},
    set(key, value) {
      if (value !== undefined) this.attributes[key] = value
      return this
    },
    end() {
      if (this.ended) return
      this.ended = true
      this.endedNano = unixNano()
    },
  }
  trace.spans.push(span)
  return span
}

export function spanSync(state, name, fn) {
  if (!state?.trace) return fn(NOOP_SPAN)
  const span = openSpan(state.trace, name, state.trace.root.spanId)
  try {
    const value = fn(span)
    span.end()
    return value
  } catch (err) {
    span.set('error', true)
    span.end()
    throw err
  }
}

export async function spanAsync(state, name, fn) {
  if (!state?.trace) return fn(NOOP_SPAN)
  const span = openSpan(state.trace, name, state.trace.root.spanId)
  try {
    const value = await fn(span)
    span.end()
    return value
  } catch (err) {
    span.set('error', true)
    span.end()
    throw err
  }
}

function snapshotSpan(span) {
  return {
    name: span.name,
    spanId: span.spanId,
    ...(span.parentSpanId ? { parentSpanId: span.parentSpanId } : {}),
    startTimeUnixNano: span.startedNano.toString(),
    endTimeUnixNano: (span.endedNano || span.startedNano).toString(),
    attributes: { ...span.attributes },
    statusCode: span.attributes.error ? 'ERROR' : 'OK',
  }
}

function buildRecord(trace, state, err) {
  const result = state.result
  const provider = result?.provider || 'mock'
  const inputTokens = estimateTokens(state.inputText)
  const outputTokens = estimateTokens(state.outputText)
  const prices = trace.opts?.prices || AZURE_OPENAI_PRICES
  const cost = estimateCostUsd(provider, inputTokens, outputTokens, prices)
  const faith = state.faith
  const latencyMs = Math.max(0, Date.now() - trace.startedMs)
  let outcome = 'error'
  let refusal = null
  if (result && result.answered === true) outcome = 'answered'
  else if (result && result.answered === false) {
    outcome = 'refused'
    refusal = result.refusal || null
  } else if (!err) outcome = 'error'
  const record = {
    schema: 'ask-sources-trace-v1',
    traceId: trace.traceId,
    time: new Date().toISOString(),
    outcome,
    refusal,
    citationCount: Array.isArray(result?.citations) ? result.citations.length : 0,
    latencyMs,
    provider,
    estimatedInputTokens: inputTokens,
    estimatedOutputTokens: outputTokens,
    estimatedTokens: inputTokens + outputTokens,
    estimatedCostUsd: cost.usd,
    costStatus: cost.status,
    faithfulness: typeof faith?.score === 'number' ? faith.score : null,
    quotesVerbatim: faith?.quotesVerbatim ?? null,
    backedSentences: faith?.backedSentences || 0,
    answerSentences: faith?.answerSentences || 0,
    questionSha256: trace.privacy.questionSha256,
    questionLength: trace.privacy.questionLength,
  }
  if (trace.privacy.questionText) record.questionText = trace.privacy.questionText
  const root = trace.root
  if (root) {
    root.set('ask.outcome', record.outcome)
    root.set('ask.refusal_code', record.refusal || '')
    root.set('ask.citation_count', record.citationCount)
    root.set('ask.latency_ms', record.latencyMs)
    root.set('ask.provider', record.provider)
    root.set('ask.estimated_tokens', record.estimatedTokens)
    root.set('ask.estimated_input_tokens', record.estimatedInputTokens)
    root.set('ask.estimated_output_tokens', record.estimatedOutputTokens)
    root.set('ask.cost_status', record.costStatus)
    if (typeof record.estimatedCostUsd === 'number') root.set('ask.estimated_cost_usd', record.estimatedCostUsd)
    root.set('ask.question.sha256', record.questionSha256)
    root.set('ask.question.length', record.questionLength)
    if (typeof record.faithfulness === 'number') root.set('ask.faithfulness', record.faithfulness)
    if (record.quotesVerbatim != null) root.set('ask.quotes_verbatim', record.quotesVerbatim)
    if (record.questionText) root.set('ask.question.text', record.questionText)
    root.end()
  }
  record.spans = trace.spans.map(snapshotSpan)
  return record
}

function writeJsonl(record, env) {
  const file = defaultTraceFile(env)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.appendFileSync(file, `${JSON.stringify(record)}\n`, 'utf8')
}

const PLACEHOLDER = /placeholder|your[_-]|changeme|example\.invalid/i

export function parseInstrumentationKey(connectionString) {
  for (const part of String(connectionString || '').split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    if (part.slice(0, i).trim().toLowerCase() !== 'instrumentationkey') continue
    const value = part.slice(i + 1).trim()
    if (value) return value
  }
  return ''
}

/** Null when Azure export must stay off. A placeholder URL or key never leaves the machine. */
export function azureExportConfig(env = {}) {
  if (String(env.ASK_SOURCES_OTEL_EXPORTER || 'local').toLowerCase() !== 'azure') return null
  const url = String(env.ASK_SOURCES_AZURE_OTLP_TRACES_URL || '').trim()
  const cs = String(env.APPLICATIONINSIGHTS_CONNECTION_STRING || '').trim()
  if (!url || !cs) return null
  if (PLACEHOLDER.test(url) || PLACEHOLDER.test(cs)) return null
  let parsed
  try { parsed = new URL(url) } catch { return null }
  if (parsed.protocol !== 'https:') return null
  const instrumentationKey = parseInstrumentationKey(cs)
  if (!instrumentationKey) return null
  return { url, instrumentationKey }
}

function otlpValue(value) {
  if (typeof value === 'boolean') return { boolValue: value }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return { intValue: value }
    return { doubleValue: value }
  }
  return { stringValue: String(value) }
}

/** OTLP/HTTP JSON. The instrumentation key is added only on this outbound copy. */
export function otlpPayload(record, instrumentationKey) {
  const spans = (record.spans || []).map((span) => ({
    traceId: record.traceId,
    spanId: span.spanId,
    ...(span.parentSpanId ? { parentSpanId: span.parentSpanId } : {}),
    name: span.name,
    kind: 1,
    startTimeUnixNano: String(span.startTimeUnixNano || '0'),
    endTimeUnixNano: String(span.endTimeUnixNano || '0'),
    attributes: Object.entries(span.attributes || {})
      .filter(([, value]) => value != null)
      .map(([key, value]) => ({ key, value: otlpValue(value) })),
    status: { code: span.statusCode === 'ERROR' ? 2 : 1 },
  }))
  const attributes = [{ key: 'service.name', value: { stringValue: 'the-big-ideas-ask-sources' } }]
  if (instrumentationKey) attributes.push({ key: 'azure.instrumentation_key', value: { stringValue: instrumentationKey } })
  return {
    resourceSpans: [{
      resource: { attributes },
      scopeSpans: [{ scope: { name: 'ask-sources', version: '1' }, spans }],
    }],
  }
}

export async function maybeExportAzure(record, env, fetchImpl) {
  const cfg = azureExportConfig(env)
  if (!cfg) return { sent: false }
  const fetchFn = fetchImpl || globalThis.fetch
  if (typeof fetchFn !== 'function') return { sent: false }
  const body = JSON.stringify(otlpPayload(record, cfg.instrumentationKey))
  const res = await fetchFn(cfg.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    signal: AbortSignal.timeout(1500),
  })
  return { sent: !!res?.ok }
}

export async function commitAskTrace(state, err) {
  const trace = state?.trace
  if (!trace || trace.committed) return null
  trace.committed = true
  let record = null
  try {
    for (const span of trace.spans) {
      if (span !== trace.root && !span.ended) span.end()
    }
    record = buildRecord(trace, state, err)
  } catch {
    return null
  }
  const opts = trace.opts || {}
  const env = trace.env || {}
  try {
    if (Array.isArray(opts.traceSink)) opts.traceSink.push(record)
    else if (String(env.ASK_SOURCES_TRACE_LOCAL || '').toLowerCase() !== 'false') writeJsonl(record, env)
  } catch {
    // A full disk must not change the answer.
  }
  try {
    await maybeExportAzure(record, env, opts.traceFetch)
  } catch {
    // A failed export must not change the answer. The local line is already written.
  }
  return record
}
