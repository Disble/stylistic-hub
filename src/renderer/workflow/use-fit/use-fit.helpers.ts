import { MAX_SCALE, MIN_SCALE } from './use-fit.constants'
import type { Size } from './use-fit.types'

/** The scale at which `drawing` fills `stage` without overflowing it, kept between the readable limits. */
export function fitScale(stage: Size, drawing: Size): number {
  if (drawing.width === 0 || drawing.height === 0) return 1
  const scale = Math.min(stage.width / drawing.width, stage.height / drawing.height)
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
}
