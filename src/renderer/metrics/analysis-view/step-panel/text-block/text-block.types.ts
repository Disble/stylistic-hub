import type { TextBlock as TextBlockData } from '../step-panel.types'

/** What a block of text needs: its title, size and text, and a class to place it where it is shown. */
export type TextBlockProps = TextBlockData & { className?: string }

/** How a block shows a JSON text: indented, or as it was recorded. */
export type TextFormat = 'pretty' | 'raw'
