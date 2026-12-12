import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'

/** The models to choose among, the chosen one, and the providers that name them. */
export interface ModelPickerProps {
  models: ModelSummary[]
  model: ModelSummary | undefined
  providers: ProviderSummary[]
  onChoose(provider: string, modelId: string): void
}
