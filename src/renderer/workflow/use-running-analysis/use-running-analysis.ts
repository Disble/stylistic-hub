import { useEffect, useState } from 'react'
import type { RunningAnalysis } from '../../../shared/bridge'
import { POLL_MS } from './use-running-analysis.constants'

/**
 * The analysis running now (the most recent, when there are several), asked of the server every second for as
 * long as the screen is mounted. Nothing running, or a server that cannot be asked, is no live state.
 */
export function useRunningAnalysis(): RunningAnalysis | undefined {
  const [analysis, setAnalysis] = useState<RunningAnalysis | undefined>()
  useEffect(() => {
    let mounted = true
    const poll = () =>
      window.hub.analyses.running().then(
        (running) => mounted && setAnalysis(running[0]),
        () => mounted && setAnalysis(undefined)
      )
    void poll()
    const timer = setInterval(() => void poll(), POLL_MS)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [])
  return analysis
}
