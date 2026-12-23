import type { CanvasCard } from '../../../shared/bridge'
import {
  FIT_PADDING,
  START_INSET,
  START_ZOOM,
  WHEEL_SENSITIVITY,
  ZOOM_RANGE
} from './canvas-surface.constants'
import type { Bounds, Size, View } from './canvas-surface.types'

/** The zoom held inside what the canvas can show. */
export function clampZoom(zoom: number): number {
  return Math.min(ZOOM_RANGE.max, Math.max(ZOOM_RANGE.min, zoom))
}

/** The view after magnifying by `factor` around `point` (screen pixels from the surface's corner), which stays put. */
export function zoomAt(view: View, factor: number, point: { x: number; y: number }): View {
  const zoom = clampZoom(view.zoom * factor)
  const ratio = zoom / view.zoom
  return { zoom, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio }
}

/** The view that shows all of `bounds` inside `size`, centred, never magnified past its own size. */
export function fitView(bounds: Bounds, size: Size): View {
  const zoom = clampZoom(
    Math.min((size.w - 2 * FIT_PADDING) / bounds.w, (size.h - 2 * FIT_PADDING) / bounds.h, 1)
  )
  return {
    zoom,
    x: (size.w - bounds.w * zoom) / 2 - bounds.x * zoom,
    y: (size.h - bounds.h * zoom) / 2 - bounds.y * zoom
  }
}

/** The view a canvas opens at: the start zoom, with the area of the cards at the corner of the surface, not fitted. */
export function startViewOf(bounds: Bounds): View {
  return {
    zoom: START_ZOOM,
    x: START_INSET.x - bounds.x * START_ZOOM,
    y: START_INSET.y - bounds.y * START_ZOOM
  }
}

/** The area the cards cover; undefined when there are none. */
export function boundsOf(cards: readonly Pick<CanvasCard, 'x' | 'y' | 'w' | 'h'>[]): Bounds | undefined {
  if (cards.length === 0) return undefined
  const left = Math.min(...cards.map(({ x }) => x))
  const top = Math.min(...cards.map(({ y }) => y))
  const right = Math.max(...cards.map(({ x, w }) => x + w))
  const bottom = Math.max(...cards.map(({ y, h }) => y + h))
  return { x: left, y: top, w: right - left, h: bottom - top }
}

/** The factor a turn of the wheel by `deltaY` magnifies by: scrolling up zooms in. */
export function wheelFactor(deltaY: number): number {
  return Math.exp(-deltaY * WHEEL_SENSITIVITY)
}
