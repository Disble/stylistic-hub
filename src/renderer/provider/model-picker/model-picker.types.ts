import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'

/** The models to choose among, the chosen one, and the providers that name them. */
export interface ModelPickerProps {
  models: ModelSummary[]
  /** The chosen model; leave it out when there is none or when the steps use several. */
  model: { provider: string; id: string } | undefined
  providers: ProviderSummary[]
  /** Shown while no model is chosen, such as "Mixed · 2 models". */
  placeholder?: string | undefined
  /** A line under the field. */
  hint?: string | undefined
  onChoose(provider: string, modelId: string): void
}
