import type { RecordedPart } from '../../datasets/recorded-parts'

/** What the panel of one context's recorded text needs. */
export interface AnnotatedTextProps {
  /** The recorded part whose paragraphs are drawn; when absent the panel keeps its head and an empty body. */
  part: RecordedPart | undefined
  /** The panel's accessible name and the semibold start of its head. */
  title: string
  /** The words after the title in the head, such as `recorded analysis · 3 suggestions`. */
  caption: string
  /** The suggestion drawn with the blue outline, if it is in this text (the watched one in Experiments). */
  selectedId?: string | undefined
  /** Whether each suggestion carries what the author decided on it. */
  decisions: boolean
  /** Extra classes for the panel, such as the divider of the right-hand pane. */
  className?: string | undefined
}
