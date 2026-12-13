import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'
import { splitModel } from '../pipeline-models'
import { LOCAL_PROVIDER_ID } from './model-names.constants'

/** The name of a provider as the hub shows it; the provider id when Pi lists none by that id. */
export function providerName(providers: ProviderSummary[], id: string): string {
  return providers.find((provider) => provider.id === id)?.name ?? id
}

/** The display name of a `provider/id` model; its id when Pi no longer lists it. */
export function modelName(models: ModelSummary[], model: string): string {
  const { provider, id } = splitModel(model)
  return models.find((m) => m.provider === provider && m.id === id)?.name ?? id
}

/** True for a model of the local model server: it runs on this computer. */
export function isLocalModel(model: string): boolean {
  return splitModel(model).provider === LOCAL_PROVIDER_ID
}
