import type { ModelSummary, PipelineStep, ProviderSummary } from '../../../shared/bridge'

/** The details of the picked step: what it does, where its text goes, and its controls. */
export interface StepPanelProps {
  step: PipelineStep
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** True when every AI step runs with the same model. */
  sharedModel: boolean
  /** True while an analysis runs: the changes made here wait for the next one. */
  running: boolean
  /** Saves one option of the step. */
  onSave(option: string, value: unknown): void
}
