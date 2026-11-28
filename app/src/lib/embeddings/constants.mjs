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
 * Cosine distance is 1 minus cosine similarity. Lower means closer.
 * The website only adds a meaning hit at or below this distance.
 *
 * Measured on the demo catalogue (the 32 research ideas plus the candidate ideas,
 * including mobile cellular telephony) with Xenova/all-MiniLM-L6-v2:
 * every hard negative's nearest idea is farther than 0.55, and the meaning matches
 * we keep are closer than 0.55. The old line of 0.80 sits in the overlap:
 * "zzqqxx" is 0.79 from mobile cellular telephony, the same distance as "jabs"
 * from smallpox vaccination, so 0.80 shows the gibberish. "jabs" is saved as
 * another name and is not asked to clear this line.
 * The 22-question ranking eval does not use this cutoff. The labelled gate does.
 * The full distributions are in docs/search-cutoff.md.
 */
export const SITE_VECTOR_MAX_DISTANCE = 0.55

/** Reciprocal rank fusion constant from Cormack, Clarke and Buettcher. */
export const RRF_K = 60

/** How many rows each list contributes on the website. The eval asks for the whole catalogue. */
export const RANK_LIST = 20
