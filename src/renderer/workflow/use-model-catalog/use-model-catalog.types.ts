import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'

/** The providers and models Pi offers, which name what the pipeline's steps run with. */
export interface ModelCatalog {
  providers: ProviderSummary[]
  models: ModelSummary[]
  /** False until Pi answered, or failed to: the cards wait instead of flashing raw model ids. */
  loaded: boolean
}
