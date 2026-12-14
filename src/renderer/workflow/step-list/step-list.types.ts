import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import type { LiveState } from '../live-state'

/** Steps of one group in order, as cards. */
export interface StepListProps {
  steps: PipelineStep[]
  models: ModelSummary[]
  selectedId: string | undefined
  onSelect(id: string): void
  /** Draws an arrow from each card to the next: the steps run one after the other. */
  connected: boolean
  /** The analysis running now, if any. */
  live?: LiveState | undefined
  /** Names the list for assistive technology. */
  label?: string | undefined
}
