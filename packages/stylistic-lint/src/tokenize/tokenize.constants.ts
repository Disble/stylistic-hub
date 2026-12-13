/** A run of letters, combining marks, digits or underscores; tokens with digits are dropped later. */
export const WORD = /[\p{L}\p{M}\p{N}_]+/gu

/**
 * Spans that are not prose: links and e-mail addresses. Words inside them are not tokens. An address starts
 * where no address character precedes it, and its domain is labels that cannot contain a dot, so a long run of
 * letters with no `@` costs linear time.
 */
export const NOT_PROSE =
  /(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu

/** What ends a sentence in the gap between two words. */
export const SENTENCE_END = /[.?!…]|\n/

/** A word with a digit or an underscore is not prose ("R2D2", "mesa_1"). */
export const HAS_DIGIT_OR_UNDERSCORE = /[\p{N}_]/u

/** Spaces only between two words (space, tab, no-break space): no punctuation and no line break. */
export const SPACES_ONLY = /^[ \t\u00A0]+$/
