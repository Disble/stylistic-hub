import type { ModelSummary, PipelineView, ProviderSummary } from '../../../shared/bridge'

/** The loaded pipeline: its summary, its canvas and the panel of the picked step. */
export interface WorkflowBoardProps {
  view: PipelineView
  models: ModelSummary[]
  providers: ProviderSummary[]
  /** Saves one option of one step. */
  onSave(step: string, option: string, value: unknown): void
  /** Goes to the AI provider screen. */
  onOpenProvider(): void
}
