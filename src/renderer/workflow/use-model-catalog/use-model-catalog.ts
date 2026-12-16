import { useEffect, useState } from 'react'
import type { ModelCatalog } from './use-model-catalog.types'

/** Loads the providers and models once; a failure leaves them empty, so cards show the ids they have. */
export function useModelCatalog(): ModelCatalog {
  const [catalog, setCatalog] = useState<ModelCatalog>({ providers: [], models: [], loaded: false })
  useEffect(() => {
    let live = true
    Promise.all([window.hub.provider.list(), window.hub.provider.listModels()]).then(
      ([providers, models]) => live && setCatalog({ providers, models, loaded: true }),
      () => live && setCatalog((current) => ({ ...current, loaded: true }))
    )
    return () => {
      live = false
    }
  }, [])
  return catalog
}
