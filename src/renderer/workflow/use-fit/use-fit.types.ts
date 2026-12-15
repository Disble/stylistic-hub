import type { RefObject } from 'react'

/** A width and a height in pixels. */
export interface Size {
  width: number
  height: number
}

/** The three elements of a fitted drawing, from the outside in. */
export interface Fit {
  /** The space the drawing is fitted to. */
  stage: RefObject<HTMLDivElement | null>
  /** Takes the size the drawing has once scaled, so the stage can center it or scroll it. */
  frame: RefObject<HTMLDivElement | null>
  /** The drawing, laid out at its own size and then scaled. */
  drawing: RefObject<HTMLDivElement | null>
}
