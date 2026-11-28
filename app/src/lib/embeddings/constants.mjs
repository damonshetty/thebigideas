/**
 * Local embedding model.
 * Xenova/all-MiniLM-L6-v2 is the quantized ONNX build of
 * sentence-transformers/all-MiniLM-L6-v2 (Apache-2.0). Each text becomes 384 numbers.
 * Azure, if Damon turns it on later, must return the same width or it is refused.
 */
export const EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2'
export const EMBEDDING_DIMS = 384
export const EMBEDDING_LICENCE = 'Apache-2.0'

/**
 * Cosine distance is 1 minus cosine similarity. The website only adds a vector hit
 * when the distance is at or below this. Measured on the first run with this model:
 * "jabs" sits about 0.79 from smallpox vaccination, and the nonsense string "zzqqxx"
 * sits about 0.82 from its nearest idea. 0.80 keeps the paraphrase and drops the nonsense.
 * The retrieval eval ranks the whole list and does not use this cutoff.
 */
export const SITE_VECTOR_MAX_DISTANCE = 0.8

/** Reciprocal rank fusion constant from Cormack, Clarke and Buettcher. */
export const RRF_K = 60

/** How many rows each list contributes on the website. The eval asks for the whole catalogue. */
export const RANK_LIST = 20
