import { useEffect } from 'react'
import { POLL_MS } from './use-poll.constants'

/** Calls `tick` every few seconds while `active`; nothing is asked again once it is not. `tick` must be stable. */
export function usePoll(tick: () => void, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const timer = setInterval(tick, POLL_MS)
    return () => clearInterval(timer)
  }, [active, tick])
}
