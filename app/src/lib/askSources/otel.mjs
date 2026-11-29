/**
 * OpenTelemetry-shaped tracing for one Ask-the-sources request.
 * The eval gate runs with node alone, so this file does not import an SDK.
 * Each span still follows the OTLP trace model: trace id, span id, parent,
 * name, start and end in Unix nanoseconds, attributes, and status.
 *
 * Privacy: span attributes never carry the question, a name, or an email.
 * They carry a SHA-256 of the normalised question and its length, so repeats
 * can be counted without keeping what was typed. A local file may still hold
 * the text when ASK_SOURCES_TRACE_QUESTION is on, and only outside production
 * and portfolio mode. That text is not copied onto a span and is not posted.
 *
 * The Aspire dashboard export is off unless OTEL_EXPORTER_OTLP_ENDPOINT (or
 * ASK_SOURCES_OTLP_ENDPOINT) names a local collector. A missing collector does
 * not change the answer. This file does not send traces to Azure Monitor.
 * The older Azure export stays available and stays off unless its own vars say so.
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

/**
 * MOCK: the offline path. The figure is zero because no model was called.
 * ESTIMATE: a rough figure for a live call. It is not an invoice.
 * Neither label is a bill.
 */
export function costLabel(provider) {
  return provider === 'azure' ? 'ESTIMATE' : 'MOCK'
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

/** W3C traceparent: version, trace id, parent span id, flags. Null when the header is unusable. */
export function parseTraceParent(header) {
  const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i.exec(String(header || '').trim())
  if (!match) return null
  const traceId = match[1].toLowerCase()
  const parentSpanId = match[2].toLowerCase()
  if (/^0+$/.test(traceId) || /^0+$/.test(parentSpanId)) return null
  return { traceId, parentSpanId, sampled: (parseInt(match[3], 16) & 1) === 1 }
}

export function startAskTrace(question, opts = {}) {
  const env = opts.env || process.env
  const incoming = parseTraceParent(opts.traceParent || env.TRACEPARENT)
  const trace = {
    traceId: incoming?.traceId || hex(16),
    remoteParentSpanId: incoming?.parentSpanId || '',
    sampled: incoming ? incoming.sampled : true,
    startedMs: Date.now(),
    env,
    opts,
    privacy: questionPrivacy(question, env),
    surface: opts.surface || env.ASK_SOURCES_SURFACE || 'direct',
    spans: [],
    committed: false,
  }
  trace.root = openSpan(trace, 'ask', trace.remoteParentSpanId || null)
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
  const label = costLabel(provider)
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
    costLabel: label,
    surface: trace.surface || 'direct',
    sampled: trace.sampled !== false,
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
    root.set('ask.cost_label', record.costLabel)
    root.set('ask.cost_note', 'not-a-bill')
    root.set('ask.refused', record.outcome === 'refused')
    root.set('ask.surface', trace.surface || 'direct')
    if (trace.surface === 'next') root.set('http.route', '/ask')
    if (typeof record.estimatedCostUsd === 'number') root.set('ask.estimated_cost_usd', record.estimatedCostUsd)
    root.set('ask.question.sha256', record.questionSha256)
    root.set('ask.question.length', record.questionLength)
    if (typeof record.faithfulness === 'number') root.set('ask.faithfulness', record.faithfulness)
    if (record.quotesVerbatim != null) root.set('ask.quotes_verbatim', record.quotesVerbatim)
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
    if (Number.isInteger(value)) return { intValue: String(value) }
    return { doubleValue: value }
  }
  return { stringValue: String(value) }
}

/** Drop question text, long free-text values, and anything that looks like a person. */
function exportableEntries(attributes) {
  const entries = []
  for (const [key, value] of Object.entries(attributes || {})) {
    if (value == null) continue
    if (key === 'ask.question.text' || key === 'questionText') continue
    if (/question\.text|prompt|email|user\.name|personal|secret|password|token/i.test(key)) continue
    if (typeof value === 'string' && value.length > 128) continue
    entries.push([key, value])
  }
  return entries
}

function otlpAttributes(attributes) {
  return exportableEntries(attributes).map(([key, value]) => ({ key, value: otlpValue(value) }))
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
    attributes: otlpAttributes(span.attributes),
    status: { code: span.statusCode === 'ERROR' ? 2 : 1 },
  }))
  const attributes = [
    { key: 'service.name', value: { stringValue: 'the-big-ideas-ask-sources' } },
    { key: 'service.namespace', value: { stringValue: 'thebigideas' } },
  ]
  if (instrumentationKey) attributes.push({ key: 'azure.instrumentation_key', value: { stringValue: instrumentationKey } })
  return {
    resourceSpans: [{
      resource: { attributes },
      scopeSpans: [{ scope: { name: 'ask-sources', version: '1' }, spans }],
    }],
  }
}

const BLOCKED_OTLP_HOST = /azure|applicationinsights|visualstudio|monitor\.microsoft/i

/** True for loopback, a private address, or a single Docker service name. */
export function isLocalOtlpHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!host || BLOCKED_OTLP_HOST.test(host)) return false
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === 'host.docker.internal') return true
  const parts = host.split('.')
  if (parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part))) {
    const nums = parts.map(Number)
    if (nums.some((n) => n > 255)) return false
    if (nums[0] === 10 || nums[0] === 127) return true
    if (nums[0] === 192 && nums[1] === 168) return true
    if (nums[0] === 172 && nums[1] >= 16 && nums[1] <= 31) return true
    return false
  }
  return !host.includes('.') && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host)
}

function otlpDisabled(env) {
  const sdk = String(env.OTEL_SDK_DISABLED || '').trim().toLowerCase()
  if (sdk === 'true' || sdk === '1') return true
  const flag = String(env.ASK_SOURCES_OTEL ?? '').trim().toLowerCase()
  return flag === 'false' || flag === '0' || flag === 'off'
}

/**
 * Null unless a local collector address is set. Public hosts and Azure hosts are refused.
 * The value is the base address, without /v1/traces. No key is read or sent.
 */
export function localOtlpConfig(env = {}) {
  if (otlpDisabled(env)) return null
  const base = String(env.OTEL_EXPORTER_OTLP_ENDPOINT || env.ASK_SOURCES_OTLP_ENDPOINT || '').trim()
  if (!base) return null
  let parsed
  try { parsed = new URL(base) } catch { return null }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password) return null
  if (!isLocalOtlpHost(parsed.hostname)) return null
  const endpoint = base.replace(/\/+$/, '').replace(/\/v1\/(traces|metrics|logs)$/i, '')
  return {
    endpoint,
    tracesUrl: `${endpoint}/v1/traces`,
    metricsUrl: `${endpoint}/v1/metrics`,
  }
}

const LATENCY_BOUNDS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]

function metricAttributes(pairs) {
  return otlpAttributes(Object.fromEntries(pairs.filter(([, value]) => value != null && value !== '')))
}

function sumMetric(name, description, unit, points) {
  return {
    name,
    description,
    unit,
    sum: { aggregationTemporality: 1, isMonotonic: true, dataPoints: points },
  }
}

/**
 * One request's metrics. The hash is not included: a metric label must stay
 * low-cardinality, and the hash already lives on the span.
 * Dollar amounts are labelled MOCK or ESTIMATE and described as not a bill.
 */
export function otlpMetrics(record) {
  const root = (record.spans || []).find((span) => span.name === 'ask') || {}
  const start = String(root.startTimeUnixNano || '0')
  const end = String(root.endTimeUnixNano || start)
  const label = record.costLabel || costLabel(record.provider)
  const shared = [
    ['ask.outcome', record.outcome || 'error'],
    ['ask.provider', record.provider || 'mock'],
    ['ask.surface', record.surface || 'direct'],
    ['cost.label', label],
  ]
  const requestAttrs = metricAttributes([
    ...shared,
    ['ask.refusal', record.refusal || 'none'],
  ])
  const basePoint = { startTimeUnixNano: start, timeUnixNano: end }
  const latency = Number(record.latencyMs) || 0
  const buckets = Array(LATENCY_BOUNDS.length + 1).fill(0)
  const bucket = LATENCY_BOUNDS.findIndex((bound) => latency <= bound)
  buckets[bucket < 0 ? LATENCY_BOUNDS.length : bucket] = 1
  const refused = record.outcome === 'refused' ? 1 : 0
  const inputTokens = Number(record.estimatedInputTokens) || 0
  const outputTokens = Number(record.estimatedOutputTokens) || 0
  const metrics = [
    {
      name: 'ask.latency',
      description: 'How long one ask took, in milliseconds.',
      unit: 'ms',
      histogram: {
        aggregationTemporality: 1,
        dataPoints: [{
          ...basePoint,
          attributes: requestAttrs,
          count: '1',
          sum: latency,
          min: latency,
          max: latency,
          bucketCounts: buckets.map(String),
          explicitBounds: LATENCY_BOUNDS,
        }],
      },
    },
    sumMetric(
      'ask.requests',
      'Ask requests. Refusal rate is ask.refusals divided by ask.requests.',
      '{request}',
      [{ ...basePoint, attributes: requestAttrs, asInt: '1' }],
    ),
    sumMetric(
      'ask.refusals',
      'Refused ask requests. Divide by ask.requests for the refusal rate. A refusal is a finished check, not a crash.',
      '{refusal}',
      [{ ...basePoint, attributes: requestAttrs, asInt: String(refused) }],
    ),
    sumMetric(
      'ask.tokens',
      'Estimated tokens for one ask, input plus output, about four characters to a token. The span has the two counts separately. cost.label MOCK means the offline path. ESTIMATE means a rough count, not a tokenizer and not a bill.',
      '{token}',
      [{ ...basePoint, attributes: metricAttributes(shared), asInt: String(inputTokens + outputTokens) }],
    ),
  ]
  if (typeof record.estimatedCostUsd === 'number') {
    metrics.push(sumMetric(
      'ask.estimated_cost_usd',
      'NOT A BILL. cost.label MOCK is the offline path and is zero. cost.label ESTIMATE is a rough figure, not an invoice.',
      'usd',
      [{ ...basePoint, attributes: metricAttributes(shared), asDouble: record.estimatedCostUsd }],
    ))
  }
  return {
    resourceMetrics: [{
      resource: {
        attributes: [
          { key: 'service.name', value: { stringValue: 'the-big-ideas-ask-sources' } },
          { key: 'service.namespace', value: { stringValue: 'thebigideas' } },
        ],
      },
      scopeMetrics: [{ scope: { name: 'ask-sources', version: '1' }, metrics }],
    }],
  }
}

function otlpRequestHeaders(env) {
  const headers = { 'content-type': 'application/json' }
  const raw = String(env?.OTEL_EXPORTER_OTLP_HEADERS || '').trim()
  if (!raw) return headers
  for (const part of raw.split(',')) {
    const eq = part.indexOf('=')
    if (eq <= 0) continue
    let name
    let value
    try {
      name = decodeURIComponent(part.slice(0, eq).trim())
      value = decodeURIComponent(part.slice(eq + 1).trim())
    } catch {
      continue
    }
    if (!name || /[\r\n:]/.test(name) || /[\r\n]/.test(value)) continue
    headers[name.toLowerCase()] = value
  }
  return headers
}

async function postJson(fetchFn, url, body, headers) {
  try {
    const res = await fetchFn(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(800),
    })
    return !!res?.ok
  } catch {
    return false
  }
}

/** Posts traces and metrics to a local collector. Off unless localOtlpConfig says so. */
export async function maybeExportLocalOtlp(record, env, fetchImpl) {
  const cfg = localOtlpConfig(env)
  if (!cfg || !record) return { sent: false, reason: 'disabled' }
  if (record.sampled === false) return { sent: false, reason: 'not-sampled' }
  const fetchFn = fetchImpl || globalThis.fetch
  if (typeof fetchFn !== 'function') return { sent: false, reason: 'no-fetch' }
  const headers = otlpRequestHeaders(env)
  const results = await Promise.allSettled([
    postJson(fetchFn, cfg.tracesUrl, otlpPayload(record, ''), headers),
    postJson(fetchFn, cfg.metricsUrl, otlpMetrics(record), headers),
  ])
  const sent = results.map((item) => item.status === 'fulfilled' && item.value === true)
  return { sent: sent.every(Boolean), traces: sent[0], metrics: sent[1] }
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
  try {
    await maybeExportLocalOtlp(record, env, opts.otlpFetch)
  } catch {
    // A missing local collector must not change the answer.
  }
  return record
}
