import { execSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'

export const SUBMISSION_TITLE = 'Zqx keyboard sample'
export const SUGGESTION_NOTE = 'Please recheck this example fixture date.'

export type RunFile = {
  member: { email: string; password: string; displayName: string }
  moderator: { email: string; password: string; displayName: string }
  suggestPath: string
  submissionTitle: string
  suggestionNote: string
}

/** Passwords stay outside the repository, in a file only this user can read. */
export function credentialsPath() {
  const file = path.resolve(process.env.TBI_E2E_CREDENTIALS || path.join(os.tmpdir(), 'tbi-e2e-credentials.json'))
  const root = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim()
  const rel = path.relative(root, file)
  if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
    throw new Error('Refusing to store test passwords inside the repository.')
  }
  return file
}
