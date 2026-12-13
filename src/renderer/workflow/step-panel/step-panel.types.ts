import type { ModelSummary, PipelineStep, ProviderSummary } from '../../../shared/bridge'

/** The details of the picked step: what it does, where its text goes, and its controls. */
export interface StepPanelProps {
  /** The picked step; none until one is picked. */
  step: PipelineStep | undefined
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** True when every AI step runs with the same model. */
  sharedModel: boolean
  /** Saves one option of the step. */
  onSave(option: string, value: unknown): void
}
