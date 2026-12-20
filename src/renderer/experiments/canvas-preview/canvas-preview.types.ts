import type { CanvasCard } from '../../../shared/bridge'

/** What the miniature of a canvas needs: its cards, where they are and how big. */
export interface CanvasPreviewProps {
  /** The cards; undefined until the first read, and drawn as an empty surface. */
  cards: Pick<CanvasCard, 'id' | 'x' | 'y' | 'w' | 'h'>[] | undefined
}

/** A card's rectangle in the miniature, in miniature pixels. */
export interface Thumb {
  id: string
  left: number
  top: number
  width: number
  height: number
}
