import type {
  Api,
  AssistantMessageEventStream,
  Context,
  Model,
  ProviderStreamOptions
} from '@earendil-works/pi-ai'

/** Pi's `stream`: `ModelRuntime.stream` in the hub, `pi-ai`'s own in tests. */
export type StreamFn = (
  model: Model<Api>,
  context: Context,
  options?: ProviderStreamOptions
) => AssistantMessageEventStream

/** What the adapter needs from Pi. */
export interface PiLlmDeps {
  stream: StreamFn
  /** The model chosen on the Provider screen, or nothing when none is. */
  getModel(): Promise<Model<Api> | undefined>
  /** How long one call may take before it is abandoned; a hung call would hold a worker slot. */
  timeoutMs?: number
}
