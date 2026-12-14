import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import type { ModelRef } from '../retired-model-notice'

/** What the model field stands for: the one global model, one model for every AI step, or several. */
export type ModelField =
  | { kind: 'global'; model: ModelRef | undefined }
  | { kind: 'uniform'; model: ModelRef | undefined; steps: PipelineStep[] }
  | { kind: 'mixed'; count: number; steps: PipelineStep[] }

/** What the confirmation dialog needs to ask before one model replaces the steps' own. */
export interface ModelConfirmation {
  model: string
  steps: string[]
  onKeep(): void
  onConfirm(): void
}

/** What the screen knows about the models when the field is chosen. */
export interface ModelFieldInput {
  models: ModelSummary[]
  /** The global model Pi runs with, if any. */
  global: ModelRef | undefined
  /** Runs an action, showing why it failed. */
  run(action: () => Promise<void>): void
  /** Saves the global model alone, on a server without the pipeline. */
  saveGlobal(provider: string, modelId: string): Promise<void>
  /** Reads the global model again after it changed. */
  refresh(): void
}
