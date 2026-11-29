declare module '*.mjs' {
  export const SITE_VECTOR_MAX_DISTANCE: number
  export const SEARCH_EMBEDDINGS_UP: string[]
  export const SEARCH_EMBEDDINGS_DOWN: string[]
  export const SCREEN_VERSION: string
  export const FLAG_LABELS: Record<string, string>
  export const SUBMISSION_EMBEDDINGS_UP: string[]
  export const SUBMISSION_EMBEDDINGS_DOWN: string[]
  export const SUBMISSION_COLUMNS_UP: string[]
  export function embedWithProvider(texts: string[], env?: Record<string, string | undefined>, fetchImpl?: typeof fetch): Promise<number[][]>
  export function embedLocal(texts: string[]): Promise<number[][]>
  export function hasEmbeddings(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, kind: string, model?: string): Promise<boolean>
  export function keywordIds(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, query: string, opts?: Record<string, unknown>): Promise<string[]>
  export function vectorIds(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, vector: number[], opts?: Record<string, unknown>): Promise<string[]>
  export function rrf(lists: string[][], k?: number): { id: string; score: number }[]
  export function prototypeTexts(): string[]
  export function flagLabelList(raw: unknown): string[]
  export function reviewSubmission(input: any, deps?: any): Promise<any>
  export function applyReviewToData(data: any, review: any): any
  export function asMatches(value: unknown): any[]
  export function loadMatchTitles(db: any, matches: any[]): Promise<Map<string, string>>
  export function loadNeighbours(db: any, opts?: any): Promise<any>
  export function lexicalNeighbourHits(db: any, search: any, rawQuery: string): Promise<any[]>
  export function upsertSubmissionEmbedding(db: any, row: any): Promise<void>
}
