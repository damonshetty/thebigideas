/**
 * Typed boundary over the plain-JavaScript engine.
 * Pages import this file. The engine stays free of app dependencies so CI can run it with node alone.
 */
import { ask as askRaw, listIdeas as listRaw } from './engine.mjs'

export type AskPoint = {
  id: string
  slug: string
  title: string
  quote: string
  url: string
  type: string
  whatItSupports: string
  checkedOn: string
  metadataOnly: boolean
  contextOnly: boolean
}

export type AskResult = {
  ok: boolean
  answered: boolean
  refusal: string | null
  message: string
  points: AskPoint[]
  citations: { url: string; quote: string; slug: string; title: string }[]
  flags: string[]
  provider: string
  excluded: { slug: string; url: string; reason: string }[]
}

export type IdeaListItem = { slug: string; title: string }

export function ask(question: string, opts?: { slug?: string }): Promise<AskResult> {
  return askRaw(question, { ...opts, surface: 'next' })
}

export function listIdeas(): IdeaListItem[] {
  return listRaw()
}
