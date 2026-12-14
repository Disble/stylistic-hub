import { useEffect, useReducer, useState } from 'react'
import type { LocalModel, ModelSummary } from '../../../shared/bridge'
import type { ModelRef } from '../retired-model-notice'
import type { ProviderData } from './use-provider-data.types'

/** What the provider screen lists: the providers and models, the chosen model, the local server, a retired choice. */
export function useProviderData() {
  const api = window.hub.provider
  const [data, setData] = useState<ProviderData>({ providers: [], models: [] })
  const [model, setModel] = useState<ModelSummary | undefined>()
  const [retired, setRetired] = useState<ModelRef | undefined>()
  const [local, setLocal] = useState<LocalModel | undefined>()
  const [reloads, refresh] = useReducer((n: number) => n + 1, 0)

  useEffect(() => {
    let live = true
    void Promise.all([
      api.list(),
      api.listModels(),
      api.getModel(),
      api.getLocal(),
      api.getRetiredModel()
    ]).then(([providers, models, chosen, server, gone]) => {
      if (!live) return
      setData({ providers, models })
      setModel(chosen)
      setLocal(server)
      setRetired(gone)
    })
    return () => {
      live = false
    }
  }, [api, reloads])

  return { data, model, setModel, retired, local, setLocal, refresh }
}
