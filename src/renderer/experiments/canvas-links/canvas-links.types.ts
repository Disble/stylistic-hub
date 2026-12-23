import type { CanvasCard } from '../../../shared/bridge'

/** A straight line of the canvas, in canvas pixels: from one point to another, always horizontal or vertical. */
export interface Link {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** What the layer of lines needs: the cards, whose stored places the lines are computed from. */
export interface CanvasLinksProps {
  cards: readonly CanvasCard[]
}
