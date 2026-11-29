/**
 * Local checks on a member's idea submission.
 * Nothing here publishes or rejects. A moderator decides.
 * Distances are cosine distance (0 means the same meaning, 1 means unrelated)
 * on normalised Xenova/all-MiniLM-L6-v2 vectors.
 */

export const SCREEN_VERSION = 'checks-1'

/**
 * At or below this distance the idea is treated as a likely duplicate.
 * Tuned on the example submissions in eval/cases.mjs: a paraphrase of penicillin
 * sits at 0.312, and a different medical idea (hand washing) sits at 0.748.
 */
export const LIKELY_DUPLICATE_DISTANCE = 0.36

/**
 * The submitter is shown an existing idea only when it is at least this close.
 * Farther matches stay off the form so a vague resemblance is not presented as a match.
 */
export const SHOW_MAX_DISTANCE = 0.55

/**
 * A category is suggested only when the nearest prototype is at least this much
 * closer than the runner-up, and not farther than CATEGORY_MAX_DISTANCE.
 * Measured with this model: a hand-washing checklist sits 0.794 from Medicine
 * and 0.917 from the next category, so 0.80 still suggests it. "It is good"
 * sits 0.695 from one category and 0.718 from the next, so the 0.04 gap
 * refuses the guess. A rainwater tank sits past 0.90 and is not suggested.
 */
export const CATEGORY_MARGIN = 0.04
export const CATEGORY_MAX_DISTANCE = 0.8

export const PUBLIC_CLOSEST = 5
export const STORED_DUPLICATE_LIMIT = 5

export function flagLabelList(raw) {
  return String(raw || '').split(',').map((part) => part.trim()).filter(Boolean).map((code) => FLAG_LABELS[code] || code)
}

export const FLAG_LABELS = {
  likely_duplicate: 'Likely duplicate',
  missing_summary: 'Needs a clearer one-line title',
  missing_problem: 'Does not say what problem it solves',
  spam: 'Possible spam',
  personal_data: 'Possible personal data',
  harmful: 'Possible harmful content',
  prompt_injection: 'Possible instructions to the software',
}

/** Fields a member is allowed to send. Everything else is dropped before save. */
export const MEMBER_FIELDS = [
  'submitter',
  'title',
  'description',
  'category',
  'link',
  'declOriginator',
  'declNoConfidential',
  'declLicence',
  'ipWarningAcknowledged',
  'licenceVersion',
  'licenceAcceptedAt',
]
