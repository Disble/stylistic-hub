import type {
  Api,
  AssistantMessage,
  Model,
  SimpleStreamOptions,
  TranscriptContext
} from '@earendil-works/pi-ai'
import type { Span } from '../../../../ports/recorder'
import type { LlmToolCall } from '../../../../ports/llm'

/** What a tool-enabled call needs from the adapter: its request, timeout and recorder. */
export interface ToolAgentDeps {
  /** The model every attempt runs with. */
  model: Model<Api>
  /** The caller signal combined with the call's timeout. */
  signal: AbortSignal
  /** The call's timeout signal. */
  timeout: AbortSignal
  /** How long one call may take, for the timeout error message. */
  timeoutMs: number
  /** Records every tool call as a local span under the call's step. */
  recorder?: { recordSpan(span: Span): Promise<void> }
  /** Makes one model request, adding fast tier, forced submit and its own span, and returns its final message. */
  request(
    context: TranscriptContext,
    options: SimpleStreamOptions,
    forceSubmit: boolean
  ): Promise<AssistantMessage>
}

/** Where one caller tool call started, in model-call order. */
export interface ToolStart {
  seq: number
  input: unknown
  startedAt: Date
}

/** The caller tool calls seen so far in one run. */
export interface ToolCallTracker {
  starts: Map<string, ToolStart>
  nextSeq: number
}

/** One finished caller tool call with its ordered record and local span. */
export interface TrackedToolEnd {
  seq: number
  call: LlmToolCall
  span: Span
}

/** What a tool-enabled call knows while its turns run: round count, final answer and stop reason. */
export interface AgentRunState<T> {
  finalizing: boolean
  final: { value: T } | undefined
  finalError: unknown
  lastAssistant: AssistantMessage | undefined
  toolRounds: number
}
