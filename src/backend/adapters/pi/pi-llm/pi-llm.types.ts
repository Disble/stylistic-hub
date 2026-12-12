import type { Api, AssistantMessage, Context, Model, ProviderStreamOptions } from '@earendil-works/pi-ai'

/** Pi's `complete`: `ModelRuntime.complete` in the hub, `pi-ai`'s own in tests. */
export type CompleteFn = (
  model: Model<Api>,
  context: Context,
  options?: ProviderStreamOptions
) => Promise<AssistantMessage>

/** What the adapter needs from Pi. */
export interface PiLlmDeps {
  complete: CompleteFn
  /** The model chosen on the Provider screen, or nothing when none is. */
  getModel(): Promise<Model<Api> | undefined>
  /** How long one call may take before it is abandoned; a hung call would hold a worker slot. */
  timeoutMs?: number
}
