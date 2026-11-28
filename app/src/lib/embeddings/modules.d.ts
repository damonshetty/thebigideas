declare module '*.mjs' {
  export const SITE_VECTOR_MAX_DISTANCE: number
  export const SEARCH_EMBEDDINGS_UP: string[]
  export const SEARCH_EMBEDDINGS_DOWN: string[]
  export function embedWithProvider(texts: string[], env?: Record<string, string | undefined>, fetchImpl?: typeof fetch): Promise<number[][]>
  export function hasEmbeddings(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, kind: string, model?: string): Promise<boolean>
  export function keywordIds(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, query: string, opts?: Record<string, unknown>): Promise<string[]>
  export function vectorIds(db: { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }, vector: number[], opts?: Record<string, unknown>): Promise<string[]>
  export function rrf(lists: string[][], k?: number): { id: string; score: number }[]
}
