import { useCallback, useState } from 'react'
import type { ExperimentDetail } from '../../../shared/bridge'
import { type ServerLoad, useServerLoad } from '../../server-ready'
import { usePoll } from '../use-poll'

/**
 * The experiment `id` with its tests, read from the server. While a test runs, or while `live` (the canvas is open),
 * it is read again every few seconds, so the page shows how a test ends; with none running nothing is asked again.
 */
export function useExperiment(
  id: string,
  live = false
): { detail: ExperimentDetail | undefined; load: ServerLoad } {
  const [detail, setDetail] = useState<ExperimentDetail>()
  const load = useServerLoad(
    useCallback(() => window.hub.experiments.get(id), [id]),
    setDetail
  )
  const running = detail?.tests.some(({ state }) => state === 'running') ?? false
  usePoll(load.retry, running || live)
  return { detail, load }
}
