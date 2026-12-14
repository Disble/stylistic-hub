import type { ModelSummary, PipelineView, ProviderSummary, RunningAnalysis } from '../../../shared/bridge'

/** The loaded pipeline: its canvas and the panel of the picked step. */
export interface WorkflowBoardProps {
  view: PipelineView
  /** The analysis running now, if any: the canvas shows it as it happens. */
  analysis: RunningAnalysis | undefined
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** Saves one option of one step. */
  onSave(step: string, option: string, value: unknown): void
}
