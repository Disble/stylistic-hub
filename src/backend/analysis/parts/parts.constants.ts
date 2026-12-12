/**
 * Characters of text per model call. The add-in sends chunks of up to 100,000 characters, which
 * as one call is slow and the likeliest to time out; about 3,000 tokens of text per call keeps the
 * answer short. The add-in finds suggestions by their text, so parts need not match its chunks.
 */
export const MAX_PART_CHARS = 12_000
