import type { ReactNode } from 'react'

/** Where the canvas is seen from: how far its origin is moved on the screen, and how much it is magnified. */
export interface View {
  x: number
  y: number
  zoom: number
}

/** A rectangle of the canvas, in canvas pixels. */
export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

/** The size of the window onto the canvas, in screen pixels. */
export interface Size {
  w: number
  h: number
}

/** What the surface needs: the area its cards cover, to fit them in view, and the cards. */
export interface CanvasSurfaceProps {
  /** The area the cards cover; none while there are no cards. */
  bounds: Bounds | undefined
  /** The cards, each positioned in canvas pixels. */
  children: ReactNode
  /** Shown over the empty surface. */
  empty?: ReactNode
}

/** What the zoom strip needs. */
export interface ZoomControlsProps {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
}
