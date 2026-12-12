import { useEffect, useState } from 'react'
import { TICK_MS } from './use-elapsed.constants'

/**
 * The milliseconds since `since`, read again every half second, or nothing when there is no start to count
 * from. Mount it fresh for each start (give it a `key`): it reads the clock once when it mounts.
 */
export function useElapsed(since: number | undefined): number | undefined {
  const [now, setNow] = useState(Date.now)
  const counting = since !== undefined

  useEffect(() => {
    if (!counting) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [counting])

  return since === undefined ? undefined : Math.max(0, now - since)
}
