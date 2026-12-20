import type { CanvasCard } from '../../../shared/bridge'
import { linksOf } from '../canvas-links'
import { boundsOf } from '../canvas-surface'
import { PREVIEW } from './canvas-preview.constants'
import type { Miniature } from './canvas-preview.types'

/**
 * The cards as rectangles in the miniature, and the lines between them: all scaled alike so the cards cover it, never
 * past their own size.
 */
export function miniatureOf(cards: CanvasCard[]): Miniature {
  const bounds = boundsOf(cards)
  if (!bounds) return { thumbs: [], links: [] }
  const room = { w: PREVIEW.w - 2 * PREVIEW.padding, h: PREVIEW.h - 2 * PREVIEW.padding }
  const scale = Math.min(room.w / bounds.w, room.h / bounds.h, 1)
  const left = (PREVIEW.w - bounds.w * scale) / 2
  const top = (PREVIEW.h - bounds.h * scale) / 2
  const at = (x: number, y: number) => ({ x: left + (x - bounds.x) * scale, y: top + (y - bounds.y) * scale })
  return {
    thumbs: cards.map(({ id, x, y, w, h }) => ({
      id,
      left: at(x, y).x,
      top: at(x, y).y,
      width: w * scale,
      height: h * scale
    })),
    links: linksOf(cards).map(({ x1, y1, x2, y2 }) => ({
      x1: at(x1, y1).x,
      y1: at(x1, y1).y,
      x2: at(x2, y2).x,
      y2: at(x2, y2).y
    }))
  }
}
