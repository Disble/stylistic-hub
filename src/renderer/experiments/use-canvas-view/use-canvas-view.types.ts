import type { PointerEventHandler } from 'react'
import type { View } from '../canvas-surface/canvas-surface.types'

/** What the surface binds to its window onto the canvas, and what its zoom strip calls. */
export interface CanvasView {
  /** The ref callback of the element the canvas is seen through. */
  viewport: (node: HTMLDivElement | null) => void
  view: View
  /** Whether a pan is under way. */
  panning: boolean
  handlers: {
    onPointerDown: PointerEventHandler<HTMLDivElement>
    onPointerMove: PointerEventHandler<HTMLDivElement>
    onPointerUp: PointerEventHandler<HTMLDivElement>
    onPointerCancel: PointerEventHandler<HTMLDivElement>
  }
  zoomBy: (factor: number) => void
  fit: () => void
}
