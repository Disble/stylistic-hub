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
  UserMessage
} from '@earendil-works/pi-ai'
import { createHash, randomUUID } from 'node:crypto'
import { z, type ZodType } from 'zod'
import type { LlmImage, LlmProgress, StructuredCallInput } from '../../../ports/llm'
import type { Span } from '../../../ports/recorder'
import type { FastTier } from '../fast-tier'
import { FORCED_TOOL_CHOICE, SUBMIT, SUBMIT_INSTRUCTION } from './pi-llm.constants'
import type { RequestTimes } from './pi-llm.types'

/** The answer schema as tool parameters, without the `$schema` marker providers do not need. */
function parametersOf(schema: ZodType): Tool['parameters'] {
  const parameters: Record<string, unknown> = z.toJSONSchema(schema)
  delete parameters['$schema']
  return parameters as Tool['parameters']
}

/**
 * The option that forces the submit tool, or nothing where thinking only allows `auto`/`none`: Pi
 * always sends adaptive thinking to `supportsMidConvoEffort` models, and models it marks `off: null`
 * cannot turn thinking off, as DeepSeek on OpenCode Go.
 */
function forcedToolChoice(model: Model<Api>): unknown {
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

/**
 * What one event of Pi's response tells the caller, or nothing for the events that change no stage (text,
 * tool-call arguments after the first, the start). The answer's first tool-call event is the model starting
 * to write; `done` is the model finishing, after which the answer is checked.
 */
function progressOf(event: AssistantMessageEvent, writing: boolean): LlmProgress | undefined {
  switch (event.type) {
    case 'thinking_start':
      return { type: 'thinking-start' }
    case 'thinking_delta':
      return { type: 'thinking-delta', text: event.delta }
    case 'toolcall_start':
      return writing ? undefined : { type: 'writing' }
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
function userContent(prompt: string, images: readonly LlmImage[] | undefined): UserMessage['content'] {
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
function systemPromptOf(system: string): string {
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

/** One line for the log from a provider's error: its text on a single line, cut at 200 characters. */
export function oneLine(text: string | undefined): string {
  const flat = (text ?? 'no message').replace(/\s+/g, ' ').trim()
  return flat.length > 200 ? `${flat.slice(0, 200)}...` : flat
}

/**
 * Passes each event of Pi's response on as progress, as it arrives, and returns the final message.
 * `onContent` is called for each event that carries part of the response, not for its start or its end.
 */
export async function follow(
  response: AssistantMessageEventStream,
  onProgress: ((progress: LlmProgress) => void) | undefined,
  onContent?: () => void
): Promise<AssistantMessage> {
  let writing = false
  for await (const event of response) {
    if (event.type !== 'start' && event.type !== 'done' && event.type !== 'error') onContent?.()
    const progress = progressOf(event, writing)
    if (progress?.type === 'writing') writing = true
    if (progress) onProgress?.(progress)
  }
  return response.result()
}

/**
 * The version of a request's fixed text: the system text, the tool with the answer schema, and the part of the
 * prompt that does not depend on the text. Requests share a version exactly when that text is equal.
 */
function promptVersion(context: Context, fixedPrompt: string | undefined): string {
  const fixed = JSON.stringify([context.systemPrompt, context.tools, fixedPrompt ?? ''])
  return createHash('sha256').update(fixed).digest('hex').slice(0, 12)
}

/** The record of one request to the provider: what was sent, what Pi's final message reports, and when. */
export function spanOf<T>(
  input: StructuredCallInput<T>,
  model: Model<Api>,
  context: Context,
  fast: FastTier | undefined,
  message: AssistantMessage,
  { startedAt, firstTokenAt }: RequestTimes
): Span {
  const call = message.content.find((block) => block.type === 'toolCall' && block.name === SUBMIT)
  return {
    id: randomUUID(),
    analysisId: input.trace?.analysisId ?? null,
    chunkId: input.trace?.chunkId ?? null,
    part: input.trace?.part ?? null,
    documentKey: input.trace?.documentKey ?? null,
    step: input.step ?? null,
    kind: 'model',
    startedAt: startedAt.toISOString(),
    endedAt: new Date().toISOString(),
    firstTokenAt: firstTokenAt?.toISOString() ?? null,
    provider: model.provider,
    model: model.id,
    fastTier: fast !== undefined,
    promptVersion: promptVersion(context, input.fixedPrompt),
    responseId: message.responseId ?? null,
    stopReason: message.stopReason,
    error: message.errorMessage ?? null,
    inputTokens: message.usage.input,
    outputTokens: message.usage.output,
    cacheReadTokens: message.usage.cacheRead,
    cacheWriteTokens: message.usage.cacheWrite,
    reasoningTokens: message.usage.reasoning ?? null,
    cost: message.usage.cost.total,
    inputCost: message.usage.cost.input,
    outputCost: message.usage.cost.output,
    cacheReadCost: message.usage.cost.cacheRead,
    cacheWriteCost: message.usage.cost.cacheWrite,
    system: context.systemPrompt ?? null,
    input: input.prompt,
    output: call?.type === 'toolCall' ? JSON.stringify(call.arguments) : null,
    images: (input.images?.length ?? 0) > 0
  }
}
