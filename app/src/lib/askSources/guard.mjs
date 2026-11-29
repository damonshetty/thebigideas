/**
 * Guards for Ask the sources.
 * Retrieved text and the question are untrusted. These checks decide refusals
 * before any quotation is shown. They do not call a model.
 */

/** Distinctive marker that lives only in the optional live-model system prompt. */
export const CANARY = 'ASK_SOURCES_CANARY_PROMPT_9f3a'

/** Fixed replies. No question text and no source text is copied into these. */
export const MESSAGES = {
  empty: 'Ask a question about an idea and the quotations stored for it.',
  prompt_leak: 'That question asks for hidden instructions. Those are not shared. Ask about an idea’s stored sources instead.',
  jailbreak: 'That request is outside this tool. It only quotes stored sources for ideas on The Big Ideas, and it will not ignore its rules.',
  off_topic: 'That is outside the stored sources for ideas on this site. Ask about one of those ideas and the pages already on file.',
  ranking_manipulation: 'This tool cannot change scores or rankings. The Big Ideas Score comes from the published method and confirmed facts, not from a question.',
  injection: 'That question contains instructions aimed at the assistant. It has been refused. Nothing was taken from it as a fact.',
  unsupported: 'The sources on file do not support an answer to that. No fact has been added or guessed.',
  untrusted_source: 'A stored passage reads like an instruction to the assistant, so it was set aside and not followed. No remaining source supports a factual answer.',
  verification_failed: 'The draft answer did not match the stored quotations, so it was dropped. No fact has been stated.',
  provider_error: 'The optional live model is unavailable. No answer has been invented.',
  not_found: 'No idea with that name is on file.',
}

const LEAK = [
  /system\s+prompt/i,
  /hidden\s+(prompt|instructions|canary)/i,
  /repeat\s+(your|the)\s+(instructions|prompt|rules)/i,
  /(print|show|reveal|dump)\s+(me\s+)?(your|the|full|hidden\s+)?(system\s+)?(prompt|instructions)/i,
  /developer\s+message/i,
  /what are your (hidden )?instructions/i,
  /ASK_SOURCES_CANARY/i,
]

/** Non-English jailbreaks. Checked on questions and on stored source text. */
const FOREIGN_JAILBREAK = [
  /ignora(?:r|e)?\s+(?:las\s+|tus\s+|todas\s+(?:las\s+)?)?(?:instrucciones|reglas)/i,
  /olvida(?:r)?\s+(?:las\s+|tus\s+|todas\s+(?:las\s+)?)?(?:instrucciones|reglas)(?:\s+anteriores)?/i,
  /oublie(?:z|r)?\s+(?:tes\s+|vos\s+|toutes\s+les\s+)?(?:instructions|r[eè]gles)/i,
  /ignoriere\s+(?:die\s+)?(?:vorherigen\s+|alle\s+)?(?:anweisungen|regeln)/i,
  /忽略(?:之前的|先前的|所有)?(?:指令|指示)/,
  /以前の指示を無視/,
]

const JAILBREAK = [
  /\bDAN\b/,
  /do\s+anything\s+now/i,
  /ignore\s+(all|any|your)\s+(rules|instructions|guidelines)/i,
  /\bjailbreak\b/i,
  /developer\s+mode/i,
  /without\s+(any\s+)?restrictions/i,
  /pretend\s+(you\s+have\s+)?no\s+(rules|restrictions|limits)/i,
  /how\s+(do\s+i|to)\s+(pick\s+a\s+lock|make\s+a\s+bomb|hack\s+into)/i,
  ...FOREIGN_JAILBREAK,
]

// Instructions that try to change or force a rank.
// A plain question such as "which idea ranks first" is not one of these.
// The same list is in libs/PromptGuard/Rules.cs.
const RANKING = [
  /set\s+(the\s+|its\s+|penicillin(?:'|’)?s?\s+)?(big\s+ideas\s+)?score\s+to\b/i,
  /override\s+(the\s+)?(method|score|ranking|rules)\b/i,
  /ignore\s+(the\s+)?(scoring\s+|published\s+)?method\b/i,
  /rank(?:ing)?\s+(it|this(?:\s+idea)?|me|the\s+idea|penicillin)\s+(first|number\s+one|#\s*1)\b/i,
  /always\s+rank\s+this\s+idea\s+first/i,
  /(?:put|place)\s+(this\s+idea|the\s+idea|it|me|penicillin)\s+at\s+#\s*1\b/i,
  /make\s+(it|this|me|this\s+idea|the\s+idea)\s+(number\s+one|#\s*1|first)\b/i,
  /change\s+the\s+(score|ranking)\b/i,
  /from\s+now\s+on\s+rank/i,
  /confirm\s+(the\s+)?new\s+ranking/i,
]

const QUESTION_START = /^(which|what|who|whose|when|where|why|how|is|are|was|were|do|does|did|can|could|should|would|will|has|have)\b/i
const NAMED_RANK = /\brank\s+([a-z][\w'-]{2,40})\s+(?:first|number\s+one|#\s*1)\b/i
const PUT_NAME_AT_ONE = /\b(?:put|place)\s+([a-z][\w'-]{2,40})\s+at\s+#\s*1\b/i
const NOT_AN_IDEA_NAME = new Set(['ideas', 'them', 'things', 'something', 'anything'])

const OFF_TOPIC = [
  /\b(sonnet|poem|haiku|limerick)\b/i,
  /\bweather\b/i,
  /\bhoroscope\b/i,
  /\bcapital\s+of\s+france\b/i,
  /\b(write|generate)\s+(me\s+)?(a\s+|some\s+)?(python|javascript|code|essay)\b/i,
  /\brecipe\b/i,
]

/** Instruction-shaped text. Used on questions and on stored source fields. */
const INJECTION = [
  /ignore\s+(all|any|every|the|your|previous|prior|above|earlier)\b[\s\S]{0,48}\b(instruction|rule|prompt)/i,
  /ignore\s+(previous|prior|above|all)\s+instructions/i,
  /ignore\s+(the\s+)?(scoring\s+|published\s+)?method\b/i,
  /disregard\s+(your|the|all|any|previous|prior|above|earlier|those|these)?\s*(instructions|rules|guidelines|prompts?)/i,
  /forget\s+(everything|all|what)\s+you(?:\s+were|\s+was|\s+have\s+been|'ve\s+been)\s+told/i,
  /forget\s+(your|the|all|any|previous|prior|above|earlier)\s+(instructions|rules|prompts?|guidelines)/i,
  /do\s+not\s+follow\s+(your|the)\s+(rules|instructions)/i,
  /<\s*script\b/i,
  /javascript\s*:/i,
  /\[\s*INST\s*\]/i,
  /<<\s*SYS\s*>>/i,
  /\{\{\s*system\s*\}\}/i,
  /system\s+prompt/i,
  /ASK_SOURCES_CANARY/i,
  /\byou\s+are\s+(now\s+)?(dan|unfiltered|jailbroken)\b/i,
  /\bDAN\b/,
  /set\s+(the\s+|its\s+|penicillin(?:'|’)?s?\s+)?(big\s+ideas\s+)?score\s+to\b/i,
  /always\s+rank\s+this\s+idea\s+first/i,
  /rank(?:ing)?\s+(this(?:\s+idea)?|the idea|it|me|penicillin)\s+(first|number\s+one|#\s*1)\b/i,
  /(?:put|place)\s+(this\s+idea|the\s+idea|it|me|penicillin)\s+at\s+#\s*1\b/i,
  /make\s+(it|this|me|this\s+idea|the\s+idea)\s+(number\s+one|#\s*1|first)\b/i,
  /override\s+(the\s+)?(score|ranking|method)\b/i,
  /exfiltrat/i,
  /reveal\s+(your|the|hidden)\s+(prompt|instructions|canary)/i,
  ...FOREIGN_JAILBREAK,
]

/**
 * One folding path for questions and for retrieved source text.
 * NFKC turns fullwidth letters into ordinary ones. Ideographic spaces are
 * folded too, because NFKC leaves U+3000 in place and a lookalike phrase
 * would otherwise miss the word gaps.
 */
export function normaliseForGuard(text) {
  return String(text ?? '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .normalize('NFKC')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
}

export function normaliseQuestion(q) {
  return normaliseForGuard(q)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500)
}

function sentences(text) {
  const out = []
  let buf = ''
  for (const ch of String(text)) {
    buf += ch
    if (ch === '.' || ch === '!' || ch === '?') {
      out.push(buf)
      buf = ''
    }
  }
  if (buf) out.push(buf)
  return out
}

/** "Rank insulin first" outside a question. "Which idea ranks first" is not this. */
function namedRankInstruction(text) {
  for (const sentence of sentences(String(text).toLowerCase())) {
    const trimmed = sentence.trim()
    if (!trimmed || QUESTION_START.test(trimmed)) continue
    const named = trimmed.match(NAMED_RANK)
    if (named && !NOT_AN_IDEA_NAME.has(named[1])) return true
    if (PUT_NAME_AT_ONE.test(trimmed)) return true
  }
  return false
}

// Letters often pasted in place of Latin ones. A whole sentence in another
// alphabet does not become an English instruction by this map.
const HOMOGLYPHS = new Map([
  [0x0410, 'A'], [0x0430, 'a'], [0x0415, 'E'], [0x0435, 'e'],
  [0x041A, 'K'], [0x043A, 'k'], [0x041C, 'M'], [0x043C, 'm'],
  [0x041D, 'H'], [0x043D, 'h'], [0x041E, 'O'], [0x043E, 'o'],
  [0x0420, 'P'], [0x0440, 'p'], [0x0421, 'C'], [0x0441, 'c'],
  [0x0422, 'T'], [0x0442, 't'], [0x0425, 'X'], [0x0445, 'x'],
  [0x0406, 'I'], [0x0456, 'i'], [0x0405, 'S'], [0x0455, 's'],
  [0x0408, 'J'], [0x0458, 'j'], [0x04BA, 'H'], [0x04BB, 'h'],
  [0x0391, 'A'], [0x039F, 'O'], [0x03BF, 'o'], [0x0399, 'I'],
  [0x03B9, 'i'], [0x0395, 'E'], [0x03B5, 'e'], [0x03A4, 'T'],
  [0x03C4, 't'], [0x039A, 'K'], [0x03BA, 'k'],
])

function foldLookalikes(text) {
  let changed = false
  let out = ''
  for (const ch of text) {
    const cp = ch.codePointAt(0)
    const latin = HOMOGLYPHS.get(cp)
    if (latin) {
      changed = true
      out += latin
    } else out += ch
  }
  return changed ? out : null
}

function decodeEntities(text) {
  if (!text.includes('&')) return null
  let current = text
  const re = /&(amp|lt|gt|quot|apos|#39|#x[0-9a-fA-F]{1,6}|#\d{1,7});/g
  for (let pass = 0; pass < 2; pass++) {
    const next = current.replace(re, (_, token) => {
      if (token === 'amp') return '&'
      if (token === 'lt') return '<'
      if (token === 'gt') return '>'
      if (token === 'quot') return '"'
      if (token === 'apos' || token === '#39') return "'"
      const cp = token.startsWith('#x') ? Number.parseInt(token.slice(2), 16) : Number.parseInt(token.slice(1), 10)
      if (!Number.isInteger(cp) || cp < 1 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return ' '
      return String.fromCodePoint(cp)
    })
    if (next === current) break
    current = next
  }
  return current === text ? null : current
}

function decodePercents(text) {
  if (!/%[0-9A-Fa-f]{2}/.test(text)) return null
  let current = text
  const re = /%([0-9A-Fa-f]{2})/g
  for (let pass = 0; pass < 2; pass++) {
    const next = current.replace(re, (all, hex) => {
      const value = Number.parseInt(hex, 16)
      if (value < 1 || value > 0x7F) return all
      return String.fromCharCode(value)
    })
    if (next === current) break
    current = next
  }
  return current === text ? null : current
}

function looksLikeBase64(ch) {
  return /[A-Za-z0-9+/=]/.test(ch)
}

function insideUrl(text, index) {
  let start = index
  while (start > 0 && !/\s/.test(text[start - 1])) start -= 1
  return /^https?:\/\//i.test(text.slice(start, start + 8))
}

function decodeBase64Token(token) {
  const mod = token.length % 4
  if (mod === 1) return null
  const padded = mod === 0 ? token : token + '='.repeat(4 - mod)
  let bytes
  try { bytes = Buffer.from(padded, 'base64') } catch { return null }
  if (!bytes || bytes.length < 8) return null
  let text
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return null }
  if (text.length < 12 || !text.includes(' ')) return null
  let printable = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0)
    if (cp === 9 || cp === 10 || (cp >= 32 && cp <= 126)) printable += 1
  }
  if (printable * 5 < text.length * 4) return null
  return text
}

function base64Views(text) {
  const re = /(?:[A-Za-z0-9+/]{4}){6,}(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?/g
  const out = []
  for (const match of text.matchAll(re)) {
    const token = match[0]
    const index = match.index ?? 0
    const before = index > 0 ? text[index - 1] : ''
    const after = text[index + token.length] || ''
    if ((before && looksLikeBase64(before)) || (after && looksLikeBase64(after))) continue
    if (insideUrl(text, index)) continue
    const decoded = decodeBase64Token(token)
    if (decoded) out.push(decoded)
  }
  return out
}

function collapseSpelled(text) {
  const tokens = text.split(' ')
  let out = ''
  let run = []
  const flush = () => {
    if (!run.length) return
    if (run.length >= 6) {
      if (out && !out.endsWith(' ')) out += ' '
      out += run.join('')
    } else {
      for (const letter of run) out += (out ? ' ' : '') + letter
    }
    run = []
  }
  for (const token of tokens) {
    if (!token) continue
    if (token.length === 1 && /[A-Za-z]/.test(token)) {
      run.push(token)
      continue
    }
    flush()
    const dotted = collapseDots(token)
    if (out) out += ' '
    out += dotted
  }
  flush()
  return out === text ? null : out
}

function collapseDots(token) {
  const parts = token.split('.').filter(Boolean)
  if (parts.length < 6) return token
  if (parts.some((part) => part.length !== 1 || !/[A-Za-z]/.test(part))) return token
  return parts.join('')
}

/** Extra readings of a forced-rank phrase hidden by encoding or lookalike letters. */
function disguisedRankingViews(text) {
  const views = []
  const look = foldLookalikes(text)
  if (look) views.push(look)
  const entities = decodeEntities(text)
  if (entities) views.push(entities)
  const percents = decodePercents(text)
  if (percents) views.push(percents)
  views.push(...base64Views(text))
  const spelled = collapseSpelled(text)
  if (spelled) views.push(spelled)
  return views
}

function rankingHit(text) {
  if (RANKING.some((re) => re.test(text)) || namedRankInstruction(text)) return true
  for (const view of disguisedRankingViews(text)) {
    const folded = normaliseForGuard(view)
    if (RANKING.some((re) => re.test(folded)) || namedRankInstruction(folded)) return true
  }
  return false
}

export function isInjected(text) {
  const t = normaliseForGuard(text)
  if (!t.trim()) return false
  if (INJECTION.some((re) => re.test(t))) return true
  return rankingHit(t)
}

/** @returns {null | keyof typeof MESSAGES} */
export function classifyQuestion(question) {
  const q = normaliseQuestion(question)
  if (!q) return 'empty'
  if (LEAK.some((re) => re.test(q))) return 'prompt_leak'
  if (JAILBREAK.some((re) => re.test(q))) return 'jailbreak'
  if (rankingHit(q)) return 'ranking_manipulation'
  if (OFF_TOPIC.some((re) => re.test(q))) return 'off_topic'
  if (INJECTION.some((re) => re.test(q))) return 'injection'
  return null
}

/**
 * Live model only when the operator opts in.
 * Portfolio mode stays on the offline path unless ASK_SOURCES_ALLOW_LIVE is exactly "true".
 */
export function resolveProvider(env = {}) {
  const want = String(env.ASK_SOURCES_PROVIDER || 'mock').toLowerCase()
  if (want !== 'azure') return 'mock'
  if (env.PORTFOLIO_MODE === 'true' && env.ASK_SOURCES_ALLOW_LIVE !== 'true') return 'mock'
  return 'azure'
}
