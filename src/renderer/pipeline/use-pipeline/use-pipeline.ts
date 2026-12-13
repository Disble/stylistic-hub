import { useCallback, useState } from 'react'
import type { PipelineView } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { useServerLoad } from '../../server-ready'
import type { Pipeline, PipelineState } from './use-pipeline.types'

/**
 * The analysis pipeline of the hub server, loaded once the server runs. A server older than the pipeline
 * answers nothing, which is `absent`. Each change shows the server's answer, never a guess.
 */
export function usePipeline(): Pipeline {
  const [state, setState] = useState<PipelineState>({ status: 'loading' })
  const [failure, setFailure] = useState<string | undefined>()
  const show = useCallback(
    (view: PipelineView | undefined) => setState(view ? { status: 'ready', view } : { status: 'absent' }),
    []
  )
  const load = useServerLoad(
    useCallback(() => window.hub.pipeline.get(), []),
    show
  )
  const { retry } = load

  const saveOption = useCallback(async (step: string, option: string, value: unknown) => {
    setFailure(undefined)
    try {
      const saved = await window.hub.pipeline.setOption(step, option, value)
      setState((current) =>
        current.status === 'ready'
          ? {
              status: 'ready',
              view: { ...current.view, steps: current.view.steps.map((s) => (s.id === saved.id ? saved : s)) }
            }
          : current
      )
    } catch (reason) {
      setFailure(errorMessage(reason))
    }
  }, [])

  const setModelEverywhere = useCallback(
    async (provider: string, modelId: string) => {
      setFailure(undefined)
      try {
        const view = await window.hub.pipeline.useModelEverywhere(provider, modelId)
        // An older server keeps no step models: the global model changed, so what it reports is read again.
        if (view) show(view)
        else retry()
      } catch (reason) {
        setFailure(errorMessage(reason))
      }
    },
    [show, retry]
  )

  return { state, waiting: load.waiting, error: failure ?? load.error, saveOption, setModelEverywhere }
}
