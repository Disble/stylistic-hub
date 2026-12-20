import type { CanvasCard } from '../../../shared/bridge'
import { boundsOf } from '../canvas-surface'
import { PREVIEW } from './canvas-preview.constants'
import type { Thumb } from './canvas-preview.types'

/** Each card as a rectangle in the miniature: all of them scaled alike so the cards cover it, never past their own size. */
export function thumbsOf(cards: Pick<CanvasCard, 'id' | 'x' | 'y' | 'w' | 'h'>[]): Thumb[] {
  const bounds = boundsOf(cards)
  if (!bounds) return []
  const room = { w: PREVIEW.w - 2 * PREVIEW.padding, h: PREVIEW.h - 2 * PREVIEW.padding }
  const scale = Math.min(room.w / bounds.w, room.h / bounds.h, 1)
  const left = (PREVIEW.w - bounds.w * scale) / 2
  const top = (PREVIEW.h - bounds.h * scale) / 2
  return cards.map(({ id, x, y, w, h }) => ({
    id,
    left: left + (x - bounds.x) * scale,
    top: top + (y - bounds.y) * scale,
    width: w * scale,
    height: h * scale
  }))
}
