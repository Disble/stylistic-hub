import type { Paragraph } from '../recorded-parts'

/** What a paragraph of marked text needs. */
export interface MarkedTextProps {
  paragraph: Paragraph
  /** The suggestion drawn with the blue outline, if it is in this paragraph. */
  selectedId?: string | undefined
  /** The author picked a suggestion in the text; without it the suggestions are not controls. */
  onSelect?: ((id: string) => void) | undefined
  /** Whether each suggestion carries what the author decided on it. */
  decisions: boolean
}

/** A piece of the author's text shown inside a card, in the face of the text. */
export interface QuoteProps {
  children: string
  /** In semibold, for the replacement. */
  strong?: boolean
}
