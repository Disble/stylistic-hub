import type { WorkflowBody } from '../../../ports/workflow-engine'

/** What the engine runs and where it keeps its runs. */
export interface OpenWorkflowEngineOptions {
  /** OpenWorkflow's own SQLite file, apart from the hub's database. */
  file: string
  workflows: Record<string, WorkflowBody>
  /** Tries per step before the run fails; Mastra's model pools retried 3 times. */
  stepAttempts?: number
  /** Runs worked on at once; a parent waiting for its children frees its slot. */
  concurrency?: number
}
