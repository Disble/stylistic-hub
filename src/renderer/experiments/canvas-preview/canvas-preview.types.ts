import type { CanvasCard } from '../../../shared/bridge'
import type { Link } from '../canvas-links'

/** What the miniature of a canvas needs: its cards, where they are and how big. */
export interface CanvasPreviewProps {
  /** The cards; undefined until the first read, and drawn as an empty surface. */
  cards: CanvasCard[] | undefined
}

/** A card's rectangle in the miniature, in miniature pixels. */
interface Thumb {
  id: string
  left: number
  top: number
  width: number
  height: number
}

/** The miniature: a rectangle for each card and the lines between them, in miniature pixels. */
export interface Miniature {
  thumbs: Thumb[]
  links: Link[]
}
