import { useCallback, useEffect, useState } from 'react'
import { errorMessage, useServerStatus } from '../hub-state'
import { RETRY_MS } from './server-ready.constants'
import { isUnreachable } from './server-ready.helpers'
import type { ServerLoad } from './server-ready.types'

/**
 * Loads from the local server whenever it is running: once it starts, again each time it comes back after a
 * restart, and again after `retry`. A server that is not running, or that refuses the connection, is not an
 * answer: the load waits and tries again, and what was loaded earlier stays. `load` and `onLoaded` must be stable.
 */
export function useServerLoad<T>(load: () => Promise<T>, onLoaded: (value: T) => void): ServerLoad {
  const running = useServerStatus()?.state === 'running'
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [unreachable, setUnreachable] = useState(false)
  const [error, setError] = useState<string>()
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (!running) return
    let live = true
    load().then(
      (value) => {
        if (!live) return
        setError(undefined)
        setLoaded(true)
        onLoaded(value)
      },
      (reason: unknown) => {
        if (!live) return
        if (isUnreachable(reason)) setUnreachable(true)
        else setError(errorMessage(reason))
      }
    )
    return () => {
      live = false
    }
  }, [running, attempt, load, onLoaded])

  // A server that refused the connection is asked again a little later.
  useEffect(() => {
    if (!unreachable) return
    const timer = setTimeout(() => {
      setUnreachable(false)
      retry()
    }, RETRY_MS)
    return () => clearTimeout(timer)
  }, [unreachable, retry])

  return { waiting: !loaded && !error, error, retry }
}
