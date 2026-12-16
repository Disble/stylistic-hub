import { useLayoutEffect, useRef } from 'react'
import { fitScale } from './use-fit.helpers'
import type { Fit } from './use-fit.types'

/**
 * Keeps a drawing scaled to the space it has, before the first paint and at every change of size of either.
 * The scale is a transform, which changes no layout, so fitting never causes another fit.
 */
export function useFit(): Fit {
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const drawing = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const outer = stage.current
    const middle = frame.current
    const inner = drawing.current
    if (!outer || !middle || !inner) return
    const fit = () => {
      const size = { width: inner.offsetWidth, height: inner.offsetHeight }
      const scale = fitScale(outer.getBoundingClientRect(), size)
      inner.style.transform = `scale(${scale})`
      // Whole pixels, rounded down: a fraction over the stage would show scrollbars on a drawing that fits.
      middle.style.width = `${Math.floor(size.width * scale)}px`
      middle.style.height = `${Math.floor(size.height * scale)}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  return { stage, frame, drawing }
}
