import { useCallback, useEffect, useRef, useState } from 'react'
import { START_VIEW } from '../canvas-surface/canvas-surface.constants'
import { fitView, startViewOf, wheelFactor, zoomAt } from '../canvas-surface/canvas-surface.helpers'
import type { Bounds, Size, View } from '../canvas-surface/canvas-surface.types'
import { OWN_CONTROLS } from './use-canvas-view.constants'
import type { CanvasView } from './use-canvas-view.types'

/**
 * Where the canvas is seen from: dragging the surface pans it, the wheel zooms around the pointer, and `zoomBy` and
 * `fit` are for the buttons. The first time cards appear the view opens at 80% with them at the corner; after that it only moves when the user
 * moves it, so a card the agent places while the user looks elsewhere never pulls the view away.
 */
export function useCanvasView(bounds: Bounds | undefined): CanvasView {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<Size>()
  // Undefined until the cards first appear in a window that has a size: the view then starts fitted to them.
  const [placed, setPlaced] = useState<View>()
  const [panning, setPanning] = useState(false)
  const last = useRef<{ x: number; y: number }>(undefined)

  const viewport = useCallback((node: HTMLDivElement | null) => {
    setElement(node)
    const box = node?.getBoundingClientRect()
    if (box && box.width > 0 && box.height > 0) setSize({ w: box.width, h: box.height })
  }, [])

  if (!placed && bounds && size) setPlaced(startViewOf(bounds))
  const view = placed ?? START_VIEW

  // A wheel listener that may cancel the page's own scroll cannot be React's, which registers it as passive.
  useEffect(() => {
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const box = element.getBoundingClientRect()
      const point = { x: event.clientX - box.left, y: event.clientY - box.top }
      setPlaced((before) => zoomAt(before ?? START_VIEW, wheelFactor(event.deltaY), point))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [element])

  const zoomBy = useCallback(
    (factor: number) => {
      const center = { x: (size?.w ?? 0) / 2, y: (size?.h ?? 0) / 2 }
      setPlaced((before) => zoomAt(before ?? START_VIEW, factor, center))
    },
    [size]
  )

  const fit = useCallback(() => {
    if (bounds && size) setPlaced(fitView(bounds, size))
  }, [bounds, size])

  const stop = useCallback(() => {
    last.current = undefined
    setPanning(false)
  }, [])

  return {
    viewport,
    view,
    panning,
    handlers: {
      onPointerDown: (event) => {
        if (event.button !== 0 || (event.target as Element).closest(OWN_CONTROLS)) return
        last.current = { x: event.clientX, y: event.clientY }
        setPanning(true)
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove: (event) => {
        const from = last.current
        if (!from) return
        last.current = { x: event.clientX, y: event.clientY }
        const dx = event.clientX - from.x
        const dy = event.clientY - from.y
        setPlaced((before) => {
          const base = before ?? START_VIEW
          return { ...base, x: base.x + dx, y: base.y + dy }
        })
      },
      onPointerUp: stop,
      onPointerCancel: stop
    },
    zoomBy,
    fit
  }
}
