import type { RunningAnalysis } from '../../shared/bridge'

/** Where the running analyses come from. */
export interface RunningSource {
  running(): Promise<RunningAnalysis[]>
}
