/** One word of the input. Offsets are UTF-16, into the original string (never a normalized copy). */
export interface Token {
  /** The word exactly as written: `input.slice(start, end)`. */
  text: string
  /** NFC and lower case: the form used for comparisons. */
  norm: string
  start: number
  end: number
  /** Index of the token in the token list. */
  index: number
  /** Index of the paragraph (text between line breaks), from 0. */
  paragraph: number
  /** Index of the sentence, from 0, counted over the whole input. */
  sentence: number
  /** Whether the token is the first word of its sentence. */
  sentenceStart: boolean
}
