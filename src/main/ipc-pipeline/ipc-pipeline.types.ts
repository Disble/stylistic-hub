import type { ModelSummary, PipelineStep, PipelineView } from '../../shared/bridge'

/** The pipeline kept by the server (`createPipelineApi`). */
export interface PipelineSource {
  /** The pipeline, or undefined when the server is older than it. */
  get(): Promise<PipelineView | undefined>
  setOption(step: string, option: string, value: unknown): Promise<PipelineStep>
  /** Forgets every step's model; undefined when the server is older than per-step models. */
  clearModels(): Promise<PipelineView | undefined>
}

/** Where the global model is set: Pi's default, through the `PiProvider`. */
export interface GlobalModel {
  setModel(provider: string, modelId: string): Promise<ModelSummary>
}
