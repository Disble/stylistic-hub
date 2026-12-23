import type { RefObject } from 'react'

/** What the find box and the text it searches share. */
export interface Find {
  /** Whether the box is open. */
  open: boolean
  query: string
  /** How many matches the open tab's text has, and the one the author is at (counted from 1; 0 when none). */
  total: number
  current: number
  setQuery: (query: string) => void
  /** Moves to the next match (or the previous one), wrapping around. */
  step: (direction: 1 | -1) => void
  close: () => void
  /** The field of the box, which Ctrl+F focuses. */
  field: RefObject<HTMLInputElement | null>
}
