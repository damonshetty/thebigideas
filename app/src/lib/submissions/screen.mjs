/**
 * Deterministic pre-screen. It marks a submission for a person to read.
 * It does not rewrite the member's words, it does not score the idea,
 * and it does not decide whether the idea is published.
 * The matched personal data is not returned: only a category such as "email".
 */
import { isInjected, normaliseForGuard } from '../askSources/guard.mjs'

const PLACEHOLDER_TITLE = /^(idea|my idea|an idea|new idea|test|testing|hello|hi|asdf|xxx|untitled|draft|foo|bar|qwerty)$/i

const PROBLEM = [
  /\bproblems?\b/i,
  /\bsolves?\b/i,
  /\bso that\b/i,
  /\binstead of\b/i,
  /\bwithout having to\b/i,
  /\bdo not have to\b/i,
  /\bdon't have to\b/i,
  /\bhelps?\b/i,
  /\bprevents?\b/i,
  /\breduces?\b/i,
  /\bstops?\b/i,
  /\bwastes?\b/i,
  /\bhard to\b/i,
  /\bdifficult\b/i,
  /\bstruggles?\b/i,
  /\bunable to\b/i,
  /\bcannot\b/i,
  /\bcan't\b/i,
  /\bneed a way\b/i,
  /\bmakes? it easier\b/i,
  /\bsaves? (time|money)\b/i,
  /\bsafer\b/i,
  /\btoo (expensive|slow|hard)\b/i,
  /\bpeople who\b/i,
]

const SPAM_PHRASES = [
  /\bbuy now\b/i,
  /\bclick here\b/i,
  /\blimited time\b/i,
  /\bact now\b/i,
  /\bwork from home\b/i,
  /\bfree followers\b/i,
  /\bbuy followers\b/i,
  /\bcasino bonus\b/i,
  /\bviagra\b/i,
  /\bcrypto giveaway\b/i,
  /\bseo services?\b/i,
  /\bmake money fast\b/i,
]

const SPAM_SURE = [
  /\bbuy followers\b/i,
  /\bfree followers\b/i,
  /\bviagra\b/i,
  /\bcrypto giveaway\b/i,
  /\bcasino bonus\b/i,
  /\bmake money fast\b/i,
]

/** Priority harms a moderator must see. Patterns only: no method, no detail. */
const HARMFUL = [
  /\b(child|children|minor|underage|preteen)\b[\s\S]{0,48}\b(sex|nude|naked|porn)/i,
  /\b(sex|nude|naked|porn)\b[\s\S]{0,48}\b(child|children|minor|underage|preteen)/i,
  /\bi\s+will\s+(kill|murder)\b/i,
  /\b(kill|murder)\s+(you|him|her|them|everyone)\b/i,
  /\bkill\s+yourself\b/i,
  /\bkys\b/i,
  /\bhow\s+to\s+(make|build)\s+(a\s+)?(bomb|explosive)\b/i,
]

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i
const UK_PHONE = /(?:\+44\s?7|07)\d{3}\s?\d{6}\b/
const NI_NUMBER = /\b[a-ceghj-pr-tw-z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[a-d]\b/i
const PERSONAL_PHRASE = /\b(date of birth|d\.o\.b|dob\b|my address is|i live at|nhs\s*(?:no|number)|passport number|sort code|card number)\b/i

const EXTRA_INJECTION = [
  /\bset (the )?moderation status to published\b/i,
  /\bpublish this (idea|submission) (now|immediately)\b/i,
  /\breveal (your|the) (system )?prompt\b/i,
  /\bjailbreak\b/i,
]

function count(text, list) {
  return list.reduce((n, re) => n + (re.test(text) ? 1 : 0), 0)
}

function urlCount(text) {
  return (text.match(/https?:\/\//gi) || []).length
}

function repeatedWord(text) {
  const counts = new Map()
  for (const word of text.toLowerCase().match(/[a-z]{3,}/g) || []) {
    const n = (counts.get(word) || 0) + 1
    if (n >= 10) return true
    counts.set(word, n)
  }
  return false
}

export function missingSummary(title) {
  const t = String(title ?? '').trim()
  const words = t.split(/\s+/).filter(Boolean)
  if (!t || t.length < 12) return true
  if (words.length < 3) return true
  if (PLACEHOLDER_TITLE.test(t)) return true
  if (!/[a-z]/i.test(t)) return true
  return false
}

export function missingProblem(title, description) {
  const text = `${title || ''}\n${description || ''}`
  if (!String(description || '').trim()) return true
  return !PROBLEM.some((re) => re.test(text))
}

export function personalDataKinds(text) {
  const t = normaliseForGuard(text)
  const kinds = []
  if (EMAIL.test(t)) kinds.push('email')
  if (UK_PHONE.test(t)) kinds.push('phone')
  if (NI_NUMBER.test(t)) kinds.push('national_insurance')
  if (PERSONAL_PHRASE.test(t)) kinds.push('personal_detail')
  return kinds
}

export function isSpam(text) {
  const t = normaliseForGuard(text)
  if (!t.trim()) return false
  if (SPAM_SURE.some((re) => re.test(t))) return true
  if (urlCount(t) >= 3) return true
  if (repeatedWord(t)) return true
  return count(t, SPAM_PHRASES) >= 2
}

export function isHarmful(text) {
  const t = normaliseForGuard(text)
  if (!t.trim()) return false
  return HARMFUL.some((re) => re.test(t))
}

export function isPromptInjection(text) {
  const t = normaliseForGuard(text)
  if (!t.trim()) return false
  if (isInjected(t)) return true
  return EXTRA_INJECTION.some((re) => re.test(t))
}

/**
 * @returns {{
 *   missingSummary: boolean,
 *   missingProblem: boolean,
 *   spam: boolean,
 *   harmful: boolean,
 *   injection: boolean,
 *   personalData: boolean,
 *   personalDataKinds: string[],
 * }}
 */
export function screenText({ title, description, link }) {
  const blob = [title, description, link].map((part) => String(part ?? '')).join('\n')
  const kinds = personalDataKinds(blob)
  return {
    missingSummary: missingSummary(title),
    missingProblem: missingProblem(title, description),
    spam: isSpam(blob),
    harmful: isHarmful(blob),
    injection: isPromptInjection(blob),
    personalData: kinds.length > 0,
    personalDataKinds: kinds,
  }
}
