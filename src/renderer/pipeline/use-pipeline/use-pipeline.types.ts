import type { PipelineView } from '../../../shared/bridge'

/** Where the pipeline stands: not answered yet, absent from an older server, or loaded. */
export type PipelineState =
  { status: 'loading' } | { status: 'absent' } | { status: 'ready'; view: PipelineView }

/** The analysis pipeline of the hub server and the ways to change it. */
export interface Pipeline {
  state: PipelineState
  /** The server is not running yet or does not answer: show a calm waiting state. */
  waiting: boolean
  /** Why the last load or change failed. */
  error: string | undefined
  /** Saves one option of one step; on failure the pipeline stays as it was and `error` says why. */
  saveOption(step: string, option: string, value: unknown): Promise<void>
  /** Makes one model the model of every AI step; on failure nothing changes and `error` says why. */
  setModelEverywhere(provider: string, modelId: string): Promise<void>
}
