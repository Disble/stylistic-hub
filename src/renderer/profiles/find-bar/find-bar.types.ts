/** Where the current search stands in the document. */
export interface MatchCount {
  /** How many matches the document holds. */
  total: number
  /** The one-based position of the selected match, or `undefined` when the selection is not on a match. */
  current: number | undefined
}
