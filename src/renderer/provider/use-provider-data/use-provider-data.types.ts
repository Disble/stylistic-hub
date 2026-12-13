import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'

/** The providers Pi offers and the models of the signed-in ones. */
export interface ProviderData {
  providers: ProviderSummary[]
  models: ModelSummary[]
}
