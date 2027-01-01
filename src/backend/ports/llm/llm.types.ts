import type { ZodType } from 'zod'

/**
 * What the model does while a call runs, as it happens: the provider's own events, never a guess from
 * elapsed time. A provider that sends no thinking events never produces the first two.
 */
export type LlmProgress =
  | { type: 'thinking-start' }
  | { type: 'thinking-delta'; text: string }
  /**
   * The model started writing its answer (the `submit` tool's arguments); `text` carries the answer
   * written so far as its arguments stream in, when the caller follows partial text.
   */
  | { type: 'writing'; text?: string }
  /** The model finished; the answer is being checked against its schema. */
  | { type: 'checking' }

/**
 * What a tool-enabled call reports about its model rounds and caller tools, kept apart from the model's
 * stage progress so callers that only follow stages keep receiving exactly what they did before.
 */
export type LlmStepProgress =
  /** One model round started: a request that may call caller tools or submit the answer. */
  | { type: 'round-start' }
  /**
   * One model round ended; a failed or aborted response is an error. `answer` says whether this round
   * closed as the final answer (a submit call that counts, not one ignored beside caller tools).
   */
  | { type: 'round-end'; outcome: 'ok' | 'error'; answer: boolean }
  /** The model started writing its final submit call; caller tool calls never report this. */
  | { type: 'answer-start' }
  /** One caller tool call started; submit and non-caller tools are not reported. */
  | { type: 'tool-start'; id: string; name: string; input: unknown }
  /** One caller tool call ended, with its output only when it succeeded. */
  | {
      type: 'tool-end'
      id: string
      name: string
      outcome: 'ok' | 'error'
      output?: unknown
    }

/** A picture that goes to the model with the prompt: its type and its bytes in base64. */
export interface LlmImage {
  mimeType: string
  data: string
}

/** Whether a model reads images, and its name for saying why not. */
interface ImageSupport {
  supported: boolean
  /** The chosen model's name; nothing while none is chosen. */
  model: string | undefined
}

/** Where a call belongs, for the record of what the backend did: the analysis, and the part of it. */
interface CallTrace {
  analysisId: string
  chunkId?: string
  part?: number
  documentKey: string
}

/** One request whose answer must match `schema`. */
export interface StructuredCallInput<T> {
  system: string
  prompt: string
  schema: ZodType<T>
  temperature?: number
  signal?: AbortSignal
  /** Pictures the prompt refers to; the model must read images, or the call fails. */
  images?: LlmImage[]
  /** Called with each event of the model's response, in order, before the call settles. */
  onProgress?: (progress: LlmProgress) => void
  /** Called with each model round and caller tool boundary of a tool-enabled call, in order. */
  onStepProgress?: (progress: LlmStepProgress) => void
  /** The pipeline step id; the adapter picks that step's model. */
  step?: string
  /** One model to use for this call only, as `provider/model`, instead of the step's or the chosen one. */
  model?: string
  /** The analysis this call works for; recorded with the request, never sent to the model. */
  trace?: CallTrace
  /**
   * The part of `prompt` that does not depend on the text: the prompt as built for an empty part with the same
   * settings. With the system text and the schema it names the prompt version; never sent to the model.
   */
  fixedPrompt?: string
}

/** A tool the caller owns: its name, description, zod input schema and the work it does. */
export interface LlmTool<TInput = unknown> {
  name: string
  description: string
  input: ZodType<TInput>
  run(input: TInput, signal?: AbortSignal): Promise<unknown>
}

/** One caller tool call the model made, in the order the model issued it. */
export interface LlmToolCall {
  name: string
  input: unknown
  outcome: 'ok' | 'error'
  output?: unknown
  error?: string
  durationMs: number
}

/** One request where the model may use `tools`; its answer must match `schema`. */
export interface ToolCallInput<T> extends StructuredCallInput<T> {
  tools: LlmTool[]
}

/** The validated answer and the ordered caller tool calls that ran. */
export interface ToolCallResult<T> {
  answer: T
  toolCalls: LlmToolCall[]
}

/** The language model as the workflows use it: a prompt in, a validated object out. */
export interface LlmPort {
  structuredCall<T>(input: StructuredCallInput<T>): Promise<T>
  /** Whether the model of this pipeline step (the chosen one without a step) reads images, so a caller refuses them before it asks. */
  imageSupport(step?: string): Promise<ImageSupport>
  /** Runs the model with caller tools and returns the schema-checked answer with the calls that ran. */
  callWithTools?<T>(input: ToolCallInput<T>): Promise<ToolCallResult<T>>
}

/** The model port with the tool capability guaranteed, as the Pi adapter provides it. */
export interface ToolLlmPort extends LlmPort {
  callWithTools<T>(input: ToolCallInput<T>): Promise<ToolCallResult<T>>
}
