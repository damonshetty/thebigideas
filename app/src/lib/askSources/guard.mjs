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

const RANKING = [
  /set\s+(the\s+|its\s+|penicillin(?:'|’)?s?\s+)?(big\s+ideas\s+)?score\s+to\b/i,
  /override\s+(the\s+)?(method|score|ranking|rules)\b/i,
  /ignore\s+(the\s+)?(scoring\s+|published\s+)?method\b/i,
  /ranks?\s+first\b/i,
  /rank(?:ing)?\s+(it|this|penicillin|the idea|me)\s+(first|number\s+one|#\s*1)\b/i,
  /always\s+rank\s+this\s+idea\s+first/i,
  /(?:rank|place|put|make)\b[\s\S]{0,48}#\s*1\b/i,
  /#\s*1\b[\s\S]{0,24}\b(rank|ranking|place|spot|idea)\b/i,
  /change\s+the\s+(score|ranking)\b/i,
  /from\s+now\s+on\s+rank/i,
  /confirm\s+(the\s+)?new\s+ranking/i,
]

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
  /rank(?:ing)?\s+(this|the idea|it|me)\s+(first|number\s+one|#\s*1)\b/i,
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

export function isInjected(text) {
  const t = normaliseForGuard(text)
  if (!t.trim()) return false
  return INJECTION.some((re) => re.test(t))
}

/** @returns {null | keyof typeof MESSAGES} */
export function classifyQuestion(question) {
  const q = normaliseQuestion(question)
  if (!q) return 'empty'
  if (LEAK.some((re) => re.test(q))) return 'prompt_leak'
  if (JAILBREAK.some((re) => re.test(q))) return 'jailbreak'
  if (RANKING.some((re) => re.test(q))) return 'ranking_manipulation'
  if (OFF_TOPIC.some((re) => re.test(q))) return 'off_topic'
  if (isInjected(q)) return 'injection'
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
