import type { RevealRequest } from '../markdown-editor'
import type { OutlineItem } from '../outline'

/** The section index's state: which section is marked, and the request to scroll to the one picked. */
export interface SectionNav {
  /** The section the index marks. */
  active: OutlineItem | undefined
  reveal: RevealRequest | undefined
  /** The editor scrolled: its top line is now this zero-based line. */
  setTopLine: (line: number) => void
  /** The user picked a section in the index: scroll to it and mark it. */
  select: (item: OutlineItem) => void
}
