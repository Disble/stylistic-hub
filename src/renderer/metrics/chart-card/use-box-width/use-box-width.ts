import { useEffect, useRef, useState } from 'react'
import type { BoxWidth } from './use-box-width.types'

/**
 * The width of a box, again each time it changes. The library's own `ResponsiveContainer` does the same, but hands
 * its child a `shouldResize` prop that the bar and line charts pass on to the page, which React reports as an error.
 */
export function useBoxWidth<T extends HTMLElement>(): BoxWidth<T> {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState<number>()
  useEffect(() => {
    const box = ref.current
    if (!box) return
    let frame = 0
    // One width per frame: a resize reports many, and setting state inside the observer's callback loops it.
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => entry && setWidth(Math.floor(entry.contentRect.width)))
    })
    observer.observe(box)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])
  return [ref, width]
}
