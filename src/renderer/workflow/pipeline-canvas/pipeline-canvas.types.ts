import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import type { LiveState } from '../live-state'

/** The pipeline drawn from the steps' groups. */
export interface PipelineCanvasProps {
  steps: PipelineStep[]
  /** Names the model each step runs with. */
  models: ModelSummary[]
  selectedId: string | undefined
  onSelect(id: string): void
  /** The analysis running now, if any. */
  live?: LiveState | undefined
}

/** The steps of one group, in order. */
interface GroupSteps {
  group: string
  steps: PipelineStep[]
}

/** Where each step goes: the connected row, the learning box under it, and sections connected to nothing. */
export interface CanvasLayout {
  /** The groups of the row that runs an analysis, in the order it runs them. */
  row: GroupSteps[]
  learning: PipelineStep[]
  onRequest: PipelineStep[]
  /** Groups from a newer server: each is a section of its own. */
  others: GroupSteps[]
}
