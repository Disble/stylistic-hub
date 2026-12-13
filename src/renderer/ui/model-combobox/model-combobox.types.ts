import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'

/** A model named by its provider and id. */
export interface ModelRef {
  provider: string
  id: string
}

/** The models to choose among, the chosen one, and what the combobox shows around them. */
export interface ModelComboboxProps {
  label: string
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** The chosen model; leave it out when there is none or when several are mixed. */
  model?: ModelRef | undefined
  /** Shown while no model is chosen, such as "Mixed · 3 models". */
  placeholder?: string | undefined
  /** Models listed first, in a group of their own. */
  suggested?: ModelRef[] | undefined
  hint?: string | undefined
  disabled?: boolean | undefined
  onChoose(provider: string, modelId: string): void
}

/** A group of models under one heading. */
export interface ModelGroup {
  key: string
  label: string
  models: ModelSummary[]
}
