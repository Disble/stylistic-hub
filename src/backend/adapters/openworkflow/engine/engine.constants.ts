import type { RunStatus } from '../../../ports/workflow-engine'

/** OpenWorkflow's statuses in the port's words. */
export const STATUS: Record<string, RunStatus> = {
  pending: 'pending',
  running: 'running',
  sleeping: 'running',
  succeeded: 'completed',
  completed: 'completed',
  failed: 'failed',
  canceled: 'canceled'
}
