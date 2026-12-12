import type { OutlineItem } from '../outline'

/** What the section index takes. */
export interface SectionIndexProps {
  outline: OutlineItem[]
  /** Sections a proposal or an analysis changed, by section id, with who changed them. */
  marked: Record<string, 'pi' | 'analysis'>
  /** Called with a section when the user picks it. */
  onSelect: (item: OutlineItem) => void
}
