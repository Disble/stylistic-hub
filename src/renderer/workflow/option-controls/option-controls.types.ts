import type { ModelSummary, PipelineOption, PipelineStep, ProviderSummary } from '../../../shared/bridge'

/** What every control of an option gets: the option of its kind, its step, the models, and how to save it. */
export interface OptionControlProps<K extends PipelineOption['kind'] = PipelineOption['kind']> {
  option: Extract<PipelineOption, { kind: K }>
  step: PipelineStep
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** True when every AI step runs with the same model. */
  sharedModel: boolean
  /** Saves the option's new value; the whole value of the option, never a part. */
  onSave(value: unknown): void
}
