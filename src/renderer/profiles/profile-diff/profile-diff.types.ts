/** A run of words in a diff view that exists only in one of the two texts. */
export interface DiffMark {
  /** Offset of the first character in the view's text. */
  from: number
  /** Offset after the last character. */
  to: number
  /** `removed` words are in the old text only, `added` words in the new text only. */
  kind: 'added' | 'removed'
}

/** The old and the new text woven into one, with the words that differ marked. */
export interface DiffView {
  text: string
  marks: DiffMark[]
}
