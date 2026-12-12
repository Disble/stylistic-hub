import { useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * A ref that always holds the value of the latest render, for callbacks that must not go stale. It is refreshed in a
 * layout effect, in the same commit as the screen: a passive effect can run after the new screen shows, and a key
 * pressed in between would reach the previous render's callback.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}
