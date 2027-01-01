import type {
  Api,
  AssistantMessage,
  AssistantMessageEvent,
  AssistantMessageEventStream,
  Context,
  ImageContent,
  Model,
  ProviderStreamOptions,
  TextContent,
  Tool,
  ToolCall,
  TranscriptContext,
  UserMessage
} from '@earendil-works/pi-ai'
import { getCurrentSystemPrompt, getCurrentTools } from '@earendil-works/pi-ai'
import { createHash, randomUUID } from 'node:crypto'
import { z, type ZodType } from 'zod'
import type { LlmImage, LlmProgress, StructuredCallInput, ToolCallInput } from '../../../ports/llm'
import type { Span } from '../../../ports/recorder'
import type { FastTier } from '../fast-tier'
import { FORCED_TOOL_CHOICE, SUBMIT, SUBMIT_INSTRUCTION } from './pi-llm.constants'
import type { RequestTimes } from './pi-llm.types'

/** The answer schema as tool parameters, without the `$schema` marker providers do not need. */
export function parametersOf(schema: ZodType): Tool['parameters'] {
  const parameters: Record<string, unknown> = z.toJSONSchema(schema)
  delete parameters['$schema']
  return parameters as Tool['parameters']
}

/**
 * The option that forces the submit tool, or nothing where thinking only allows `auto`/`none`: Pi
 * always sends adaptive thinking to `supportsMidConvoEffort` models, and models it marks `off: null`
 * cannot turn thinking off, as DeepSeek on OpenCode Go.
 */
export function forcedToolChoice(model: Model<Api>): unknown {
  const adaptive = (model.compat as { supportsMidConvoEffort?: boolean } | undefined)?.supportsMidConvoEffort
  const alwaysOn = model.reasoning && model.thinkingLevelMap?.off === null
  return adaptive || alwaysOn ? undefined : FORCED_TOOL_CHOICE[model.api]
}

/**
 * Pi turns optional properties into required nullable ones for strict tools, so an omitted field
 * arrives as `null`. Drops those keys; used only when the answer does not parse as sent.
 */
function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutNulls)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v !== null)
      .map(([k, v]) => [k, withoutNulls(v)])
  )
}

/**
 * The arguments of the model's `submit` call. A call that was aborted by our timeout, failed, or
 * answered without calling the tool is an error that names the model.
 */
export function submittedArguments(
  message: AssistantMessage,
  model: Model<Api>,
  timedOut: boolean,
  timeoutMs: number
): unknown {
  if (message.stopReason === 'aborted' && timedOut) {
    throw new Error(`${model.provider}/${model.id} did not answer within ${timeoutMs / 1000} s`)
  }
  if (message.stopReason === 'error' || message.stopReason === 'aborted') {
    throw new Error(`The model request failed: ${message.errorMessage ?? message.stopReason}`)
  }
  const call = message.content.find((block) => block.type === 'toolCall' && block.name === SUBMIT)
  if (!call || call.type !== 'toolCall')
    throw new Error(
      `${model.provider}/${model.id} did not call ${SUBMIT} (stop reason: ${message.stopReason})`
    )
  return call.arguments
}

/** The submitted answer as `schema` describes it, retrying without the nulls Pi adds to omitted fields. */
export function parseSubmitted<T>(schema: ZodType<T>, submitted: unknown): T {
  const asSent = schema.safeParse(submitted)
  const parsed = asSent.success ? asSent : schema.safeParse(withoutNulls(submitted))
  if (!parsed.success) {
    throw new Error(`The submitted answer does not match the schema: ${z.prettifyError(parsed.error)}`)
  }
  return parsed.data
}

/** The answer text written so far in a partially received `submit` tool call. */
function answerTextOf(event: AssistantMessageEvent): string | undefined {
  if (event.type !== 'toolcall_start' && event.type !== 'toolcall_delta' && event.type !== 'toolcall_end') {
    return undefined
  }
  if (toolCallNameOf(event) !== SUBMIT) return undefined
  const block = event.type === 'toolcall_end' ? event.toolCall : event.partial.content[event.contentIndex]
  if (block?.type !== 'toolCall') return undefined
  const answer = (block.arguments as { answer?: unknown } | undefined)?.answer
  return typeof answer === 'string' ? answer : undefined
}

/**
 * What one event of Pi's response tells the caller, or nothing for the events that change no stage (text,
 * tool-call arguments after the first, the start). The answer's first tool-call event is the model starting
 * to write; `done` is the model finishing, after which the answer is checked.
 */
function progressOf(
  event: AssistantMessageEvent,
  writing: boolean,
  withPartial: boolean
): LlmProgress | undefined {
  switch (event.type) {
    case 'thinking_start':
      return { type: 'thinking-start' }
    case 'thinking_delta':
      return { type: 'thinking-delta', text: event.delta }
    case 'toolcall_start':
      return writing ? undefined : { type: 'writing' }
    case 'toolcall_delta':
    case 'toolcall_end': {
      if (!withPartial) return undefined
      const text = answerTextOf(event)
      return text === undefined ? undefined : { type: 'writing', text }
    }
    case 'done':
      return { type: 'checking' }
    default:
      return undefined
  }
}

/** Whether Pi lists images among what the model takes in. */
export function readsImages(model: Model<Api>): boolean {
  return model.input.includes('image')
}

/** Why a call with images is refused for a model that does not read them. */
export function imagesRefusal(model: Model<Api>): string {
  return `${model.provider}/${model.id} does not read images`
}

/** The user's message: the prompt alone, or the prompt followed by its pictures. */
export function userContent(prompt: string, images: readonly LlmImage[] | undefined): UserMessage['content'] {
  if (!images?.length) return prompt
  const text: TextContent = { type: 'text', text: prompt }
  const pictures = images.map(({ data, mimeType }): ImageContent => ({ type: 'image', data, mimeType }))
  return [text, ...pictures]
}

/**
 * The system prompt as the model receives it: the caller's text, followed by the instruction that asks for the `submit`
 * tool. A text that already ends with that instruction (a recorded system prompt sent again as it was) goes as it
 * is, so the instruction is never added twice; every other text is followed by it exactly as before.
 */
export function systemPromptOf(system: string): string {
  return system.endsWith(SUBMIT_INSTRUCTION) ? system : `${system}\n\n${SUBMIT_INSTRUCTION}`
}

/** What `structuredCall` sends to Pi: the context with the forced `submit` tool, and the options of this one call. */
export function requestOf<T>(
  { system, prompt, schema, temperature, signal, images }: StructuredCallInput<T>,
  model: Model<Api>,
  timeout: AbortSignal,
  fast?: FastTier
): [Context, ProviderStreamOptions] {
  const tool: Tool = {
    name: SUBMIT,
    description: 'Submit your final answer. Call this exactly once.',
    parameters: parametersOf(schema),
    constrainedSampling: { type: 'json_schema', strict: 'prefer' }
  }
  const toolChoice = forcedToolChoice(model)
  return [
    {
      systemPrompt: systemPromptOf(system),
      messages: [{ role: 'user', content: userContent(prompt, images), timestamp: Date.now() }],
      tools: [tool]
    },
    {
      ...(temperature === undefined ? {} : { temperature }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      // Each call is its own conversation. OpenCode refuses a request without one (Pi turns it
      // into x-opencode-session); other providers use it only for cache affinity.
      sessionId: randomUUID(),
      ...(toolChoice === undefined ? {} : { toolChoice }),
      ...fast
    } as ProviderStreamOptions
  ]
}

/**
 * The problem code of a provider failure, or nothing when it is neither a consumption limit nor an actual
 * connection or transport failure. Overload, plain 5xx and plain 429 stay generic.
 */
export function providerErrorCode(error: unknown): 'quota' | 'connection' | undefined {
  const message = error instanceof Error ? error.message : String(error)
  if (
    /GoUsageLimitError|FreeUsageLimitError|Monthly usage limit reached|available balance|insufficient_quota|out of budget|quota exceeded|billing|subscription_sharing_usage_limit_exceeded|subscription_sharing_workplace_individual_usage_limit_exceeded|"code"\s*:\s*"?1308(?![0-9])|reached (?:your monthly|today's) .*?(?:allowance|limit)|Monthly Google AI Ultra allowance reached|is not available on the Google AI Ultra plan|\bquota\b[^\n]{0,30}?(?:exhausted|exceeded|limit|reached)|(?:exhausted|exceeded|limit|reached)[^\n]{0,30}?\bquota\b|usage[\s_-]?limit|insufficient[\s_-]?credits|out of credits/i.test(
      message
    )
  )
    return 'quota'
  if (
    /\bfetch failed\b|\bnetwork[\s_-]?error\b|\bconnection[\s_-]?(?:error|refused|lost|closed|reset|dropped)\b|\bconnection (?:was )?dropped\b|\bconnection reset by peer\b|\bother side closed\b|\bsocket hang up\b|\bsocket connection was closed\b|\bgetaddrinfo\b|\bENOTFOUND\b|\bEAI_AGAIN\b|(?<![a-z0-9_])(?:ECONNRESET|ECONNABORTED|ECONNREFUSED|ETIMEDOUT|EPIPE)(?![a-z0-9_])|\brequest to \S+ failed, reason:|\breset before headers\b|\bupstream[\s_-]?connect\b|\bstream (?:was )?interrupted\b|\bstream ended before\b|\bstream disconnected before completion\b|\bended without\b|\bended the response before it was complete\b|\bcut short after the reply had begun\b|\bpending stream has been canceled\b|\bhttp2 request did not get a response\b|\bconnection to the provider was reset\b|\bwebsocket[\s_-]?(?:closed|error)\b|\bcould not (?:reach|connect)\b|\bunable to (?:reach|connect)\b|\bfailed to connect\b|\bconnect(?:ion)? failed\b|\btimed? out\b|\btimeout\b/i.test(
      message
    )
  )
    return 'connection'
  return undefined
}

/** One line for the log from a provider's error: its text on a single line, cut at 200 characters. */
export function oneLine(text: string | undefined): string {
  const flat = (text ?? 'no message').replace(/\s+/g, ' ').trim()
  return flat.length > 200 ? `${flat.slice(0, 200)}...` : flat
}

/** The name of a tool call event, when the provider has already reported it. */
function toolCallNameOf(event: AssistantMessageEvent): string | undefined {
  if (event.type !== 'toolcall_start' && event.type !== 'toolcall_delta' && event.type !== 'toolcall_end') {
    return undefined
  }
  const block = event.type === 'toolcall_end' ? event.toolCall : event.partial.content[event.contentIndex]
  return block?.type === 'toolCall' ? block.name : undefined
}

/**
 * Passes each event of Pi's response on as progress, as it arrives, and returns the final message.
 * `onContent` is called for each event that carries part of the response, not for its start or its end.
 * `onToolCallStart` receives the name of each tool call once, as soon as the provider reports it.
 */
export async function follow(
  response: AssistantMessageEventStream,
  onProgress: ((progress: LlmProgress) => void) | undefined,
  onContent?: () => void,
  onToolCallStart?: (name: string) => void,
  withPartial = false
): Promise<AssistantMessage> {
  let writing = false
  const reportedTools = new Set<number>()
  for await (const event of response) {
    if (event.type !== 'start' && event.type !== 'done' && event.type !== 'error') onContent?.()
    if (event.type === 'toolcall_start' || event.type === 'toolcall_delta' || event.type === 'toolcall_end') {
      const name = toolCallNameOf(event)
      if (name !== undefined && !reportedTools.has(event.contentIndex)) {
        reportedTools.add(event.contentIndex)
        onToolCallStart?.(name)
      }
    }
    const progress = progressOf(event, writing, withPartial)
    if (progress?.type === 'writing' && progress.text === undefined) writing = true
    if (progress) onProgress?.(progress)
  }
  return response.result()
}

/** Whether the round's final message closes as the accepted answer, not an ignored submit beside caller tools or a cut-short one. */
export function answeredInRound(message: AssistantMessage, forceSubmit: boolean): boolean {
  if (message.stopReason === 'error' || message.stopReason === 'aborted' || message.stopReason === 'length')
    return false
  const submitted = message.content.some((block) => block.type === 'toolCall' && block.name === SUBMIT)
  const calledTools = message.content.some((block) => block.type === 'toolCall' && block.name !== SUBMIT)
  return submitted && (!calledTools || forceSubmit)
}

/**
 * The version of a request's fixed text: the system text, the tool with the answer schema, and the part of the
 * prompt that does not depend on the text. Requests share a version exactly when that text is equal.
 */
function promptVersion(context: Context, fixedPrompt: string | undefined): string {
  const fixed = JSON.stringify([context.systemPrompt, context.tools, fixedPrompt ?? ''])
  return createHash('sha256').update(fixed).digest('hex').slice(0, 12)
}

/** The fields a model request span carries beyond the call's trace and step. */
interface SpanContent {
  system: string | null
  input: string
  output: string | null
  images: boolean
}

/** A value or nothing, as the span stores it. */
function nullable<T>(value: T | undefined | null): T | null {
  return value ?? null
}

/** The trace fields a model span carries, with missing ones left null. */
function traceFieldsOf<T>(input: Pick<StructuredCallInput<T>, 'trace' | 'step'>) {
  const trace = input.trace
  return {
    analysisId: nullable(trace?.analysisId),
    chunkId: nullable(trace?.chunkId),
    part: nullable(trace?.part),
    documentKey: nullable(trace?.documentKey),
    step: nullable(input.step)
  }
}

/** The token and cost fields Pi reports for one model response. */
function usageFieldsOf(message: AssistantMessage) {
  const { usage } = message
  return {
    inputTokens: usage.input,
    outputTokens: usage.output,
    cacheReadTokens: usage.cacheRead,
    cacheWriteTokens: usage.cacheWrite,
    reasoningTokens: nullable(usage.reasoning),
    cost: usage.cost.total,
    inputCost: usage.cost.input,
    outputCost: usage.cost.output,
    cacheReadCost: usage.cost.cacheRead,
    cacheWriteCost: usage.cost.cacheWrite
  }
}

/** The fields of one model attempt, independent of what it sent and received. */
function attemptFieldsOf<T>(
  input: Pick<StructuredCallInput<T>, 'trace' | 'step' | 'fixedPrompt'>,
  model: Model<Api>,
  context: Context,
  fast: FastTier | undefined,
  message: AssistantMessage,
  { startedAt, firstTokenAt }: RequestTimes
) {
  return {
    id: randomUUID(),
    ...traceFieldsOf(input),
    kind: 'model' as const,
    startedAt: startedAt.toISOString(),
    endedAt: new Date().toISOString(),
    firstTokenAt: firstTokenAt === undefined ? null : firstTokenAt.toISOString(),
    provider: model.provider,
    model: model.id,
    fastTier: fast !== undefined,
    promptVersion: promptVersion(context, input.fixedPrompt),
    responseId: nullable(message.responseId),
    stopReason: message.stopReason,
    error: nullable(message.errorMessage),
    ...usageFieldsOf(message)
  }
}

/** One model request span with the trace, timing, usage and cost Pi reported. */
function spanRecord<T>(
  input: Pick<StructuredCallInput<T>, 'trace' | 'step' | 'fixedPrompt'>,
  model: Model<Api>,
  context: Context,
  fast: FastTier | undefined,
  message: AssistantMessage,
  times: RequestTimes,
  content: SpanContent
): Span {
  return {
    ...attemptFieldsOf(input, model, context, fast, message, times),
    system: content.system,
    input: content.input,
    output: content.output,
    images: content.images
  }
}

/** The record of one request to the provider: what was sent, what Pi's final message reports, and when. */
export function spanOf<T>(
  input: StructuredCallInput<T>,
  model: Model<Api>,
  context: Context,
  fast: FastTier | undefined,
  message: AssistantMessage,
  times: RequestTimes
): Span {
  const call = message.content.find((block) => block.type === 'toolCall' && block.name === SUBMIT)
  return spanRecord(input, model, context, fast, message, times, {
    system: context.systemPrompt ?? null,
    input: input.prompt,
    output: call?.type === 'toolCall' ? JSON.stringify(call.arguments) : null,
    images: (input.images?.length ?? 0) > 0
  })
}

/** The output a model response carries for the record: its tool call arguments, or its text. */
function messageOutput(message: AssistantMessage): string | null {
  const calls = message.content.filter((block): block is ToolCall => block.type === 'toolCall')
  const [only] = calls
  if (calls.length === 1 && only) return JSON.stringify(only.arguments)
  if (calls.length > 1) {
    return JSON.stringify(calls.map((call) => ({ name: call.name, arguments: call.arguments })))
  }
  const text = message.content
    .filter((block): block is TextContent => block.type === 'text')
    .map((block) => block.text)
    .join('')
  return text.length > 0 ? text : null
}

/** The record of one model request made by a tool-enabled call, from its transcript and answer. */
export function agentSpanOf<T>(
  input: ToolCallInput<T>,
  model: Model<Api>,
  context: TranscriptContext,
  fast: FastTier | undefined,
  message: AssistantMessage,
  times: RequestTimes
): Span {
  const systemPrompt = getCurrentSystemPrompt(context.messages)
  const tools = getCurrentTools(context.messages)
  const view: Context = { systemPrompt, messages: context.messages, tools }
  return spanRecord(input, model, view, fast, message, times, {
    system: systemPrompt,
    input: JSON.stringify(context.messages.filter((message) => message.role !== 'system')),
    output: messageOutput(message),
    images: (input.images?.length ?? 0) > 0
  })
}
