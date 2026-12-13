/** The line break that ends a text, if any: none, `\n` or `\r\n`, repeated. */
export const TRAILING_BREAKS = /(?:\r?\n)*$/

/** An unchanged stretch of this many characters or fewer (spaces apart) does not split two changes into separate marks. */
export const SHORT_COMMON = 4

/** Two lines are the same line, edited, when at least this share of the longer one is common to both. */
export const SIMILAR_LINE = 0.4

/** Blocks of changed lines with more line pairs than this are not paired: the block is diffed as one text. */
export const MAX_PAIRS = 400
