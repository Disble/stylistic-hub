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
  /**
   * The model a pipeline step runs with: its own choice while Pi offers it, else the one chosen on the Provider
   * screen. Without it every call runs with `getModel`; a call without a step always does.
   */
  modelFor?(step: string): Promise<Model<Api> | undefined>
  /** How long one call may take before it is abandoned; a hung call would hold a worker slot. */
  timeoutMs?: number
  /**
   * Whether to ask the provider for its faster tier, read on every call (the user's switch). Without it
   * every request goes out at the standard tier.
   */
  fastMode?(): boolean | Promise<boolean>
  /** Where the one warning goes when a fast call fails and is retried; the backend's stderr by default. */
  log?(message: string): void
}
