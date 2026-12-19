import type { TextBlock as TextBlockData } from '../step-panel.types'

/** What a block of text needs: its title, size and text. */
export type TextBlockProps = TextBlockData

/** How a block shows a JSON text: indented, or as it was recorded. */
export type TextFormat = 'pretty' | 'raw'
