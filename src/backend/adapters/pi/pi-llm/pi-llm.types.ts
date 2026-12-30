import type {
  Api,
  AssistantMessageEventStream,
  Context,
  Model,
  ProviderStreamOptions
} from '@earendil-works/pi-ai'
import type { Recorder } from '../../../ports/recorder'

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
  /** The exact available model for a `provider/id`, for one call that chose its own model. */
  modelById?(id: string): Promise<Model<Api> | undefined>
  /** How long one call may take before it is abandoned; a hung call would hold a worker slot. */
  timeoutMs?: number
  /**
   * Whether to ask the provider for its faster tier, read on every call (the user's switch). Without it
   * every request goes out at the standard tier.
   */
  fastMode?(): boolean | Promise<boolean>
  /** Where the one warning goes when a fast call fails and is retried; the backend's stderr by default. */
  log?(message: string): void
  /** Where each request to the provider is kept, with its tokens, cost and content; without it nothing is kept. */
  recorder?: Pick<Recorder, 'recordSpan'>
}

/** When one request to the provider started, and when its response began to arrive, if it sent any part of it. */
export interface RequestTimes {
  startedAt: Date
  firstTokenAt: Date | undefined
}
