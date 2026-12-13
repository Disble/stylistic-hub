import type { PipelineView, StepView } from '../pipeline-view'

/** The saved value of every step's options, which the service reads and writes; the SQLite repository is one. */
interface StepSettingsStore {
  all(): Record<string, Record<string, unknown>>
  set(step: string, option: string, value: unknown): void
  delete(step: string, option: string): void
  deleteModels(): void
}

/** The preferences the pipeline shows and edits, which keep their own home because the add-in reads them. */
interface PipelinePreferences {
  getCorrectionInstructions(): string | null
  setCorrectionInstructions(value: string | null): string | null
  getFastMode(): boolean
  setFastMode(enabled: boolean): boolean
}

/** What the service needs from the outside. */
export interface PipelineServiceDeps {
  settings: StepSettingsStore
  preferences: PipelinePreferences
  /** The `provider/id` a step really runs with for its choice (or none): its choice while Pi offers it, else the global model; nothing when no model exists. */
  effectiveModel(chosen: string | null): Promise<string | null>
  /** Whether the model chosen on the Provider screen has a faster tier; with no answer, the switch is offered. */
  fastSupported?(): Promise<boolean>
}

/** The pipeline as the API serves it. */
export interface PipelineService {
  /** The catalog with the current values. */
  view(): Promise<PipelineView>
  /** The model a step has chosen, or nothing when it follows the global model. */
  chosenModel(step: string): string | null
  /** The switches of a toggles option, each group at its saved value or its default; nothing for an option that is not one. Read when asked, so a switch applies to the next call. */
  toggles(step: string, option: string): Record<string, boolean>
  /** Saves one option of one step, or throws a `Problem` (`not_found`, `invalid_value`), and answers the step. */
  setOption(step: string, option: string, value: unknown): Promise<StepView>
  /** Forgets the model chosen for every step, so all of them follow the global model, and answers the view. */
  clearModels(): Promise<PipelineView>
}
