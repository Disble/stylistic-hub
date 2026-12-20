import { useCallback, useEffect, useState } from 'react'
import type { ExperimentDetail } from '../../../shared/bridge'
import { type ServerLoad, useServerLoad } from '../../server-ready'
import { POLL_MS } from './use-experiment.constants'

/**
 * The experiment `id` with its tests, read from the server. While a test runs it is read again every few seconds,
 * so the page shows how it ends; with none running nothing is asked again.
 */
export function useExperiment(id: string): { detail: ExperimentDetail | undefined; load: ServerLoad } {
  const [detail, setDetail] = useState<ExperimentDetail>()
  const load = useServerLoad(
    useCallback(() => window.hub.experiments.get(id), [id]),
    setDetail
  )
  const running = detail?.tests.some(({ state }) => state === 'running') ?? false
  const { retry } = load
  useEffect(() => {
    if (!running) return
    const timer = setInterval(retry, POLL_MS)
    return () => clearInterval(timer)
  }, [running, retry])
  return { detail, load }
}
