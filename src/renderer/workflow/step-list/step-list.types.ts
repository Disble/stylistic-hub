import type { ModelSummary, PipelineStep } from '../../../shared/bridge'

/** Steps of one group in order, as cards. */
export interface StepListProps {
  steps: PipelineStep[]
  models: ModelSummary[]
  selectedId: string | undefined
  onSelect(id: string): void
  /** Draws an arrow from each card to the next: the steps run one after the other. */
  connected: boolean
  /** Names the list for assistive technology. */
  label?: string | undefined
}
