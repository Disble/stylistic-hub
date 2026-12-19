/** What a status mark says: the word, the color of its mark, and whether the mark is round. */
export interface StatusMarkProps {
  text: string
  /** The color of the mark. */
  tone: 'success' | 'danger' | 'warning' | 'brand' | 'neutral'
  /** A circle for what went well, a square for anything else, so the mark does not rely on color alone. */
  round: boolean
}
