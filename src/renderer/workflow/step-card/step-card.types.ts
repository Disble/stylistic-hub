import type { ModelSummary, PipelineStep } from '../../../shared/bridge'

/** One step as a card: what it is, the model it runs with, and whether it can be adjusted. */
export interface StepCardProps {
  step: PipelineStep
  /** Names the model the step runs with. */
  models: ModelSummary[]
  selected: boolean
  onSelect(id: string): void
}
