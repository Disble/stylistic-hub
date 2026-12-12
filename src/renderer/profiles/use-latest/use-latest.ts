import { useEffect, useRef, type RefObject } from 'react'

/** A ref that always holds the value of the latest render, for callbacks that must not go stale. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref
}
