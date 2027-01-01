import type {
  Api,
  AssistantMessage,
  AssistantMessageEventStream,
  Model,
  ProviderStreamOptions
} from '@earendil-works/pi-ai'
import type { StructuredCallInput, ToolLlmPort } from '../../../ports/llm'
import type { Span } from '../../../ports/recorder'
import { Problem } from '../../../analysis/errors'
import { fastTierOf, type FastTier } from '../fast-tier'
import { SUBMIT } from './pi-llm.constants'
import { runToolAgent } from './agent'
import {
  agentSpanOf,
  answeredInRound,
  follow,
  forcedToolChoice,
  imagesRefusal,
  oneLine,
  parseSubmitted,
  readsImages,
  requestOf,
  spanOf,
  submittedArguments
} from './pi-llm.helpers'
import type { PiLlmDeps, RequestTimes, StreamFn } from './pi-llm.types'

/**
 * Structured output over Pi, streamed so the caller can follow the response: the answer schema becomes the parameters of a `submit` tool the model
 * is forced to call, and zod validates what it submits. Custom code: Pi has no structured-output
 * call (see docs/architecture.md).
 *
 * While the fast-mode switch is on, a model that has a faster provider tier is asked for it. A fast call that
 * fails is retried once at the standard tier and the model is not asked for fast again until the process
 * restarts, so fast mode is never worse than the standard one.
 */
export function createPiLlm({
  stream,
  getModel,
  modelFor,
  modelById,
  timeoutMs = 180_000,
  fastMode = () => false,
  log = (message) => console.error(`backend: ${message}`),
  recorder
}: PiLlmDeps): ToolLlmPort {
  /** The `provider/id` of every model whose fast call failed; they go out at the standard tier from then on. */
  const withoutFast = new Set<string>()

  /** The model of a call, or the reason it cannot be used or read its pictures. */
  async function usableModel(
    input: Pick<StructuredCallInput<unknown>, 'model' | 'step' | 'images'>
  ): Promise<Model<Api>> {
    const model = await modelOf(input)
    if (!model) throw noModel(input)
    if (input.images?.length && !readsImages(model)) throw new Error(imagesRefusal(model))
    return model
  }

  /** Follows a request to its final message and records its span. */
  async function recordedMessage(
    pending: AssistantMessageEventStream,
    input: Pick<StructuredCallInput<unknown>, 'onProgress'>,
    times: RequestTimes,
    onToolCallStart: ((name: string) => void) | undefined,
    spanOfMessage: (message: AssistantMessage) => Span,
    withPartial = false
  ): Promise<AssistantMessage> {
    const message = await follow(
      pending,
      input.onProgress,
      () => {
        times.firstTokenAt ??= new Date()
      },
      onToolCallStart,
      withPartial
    )
    await recorder?.recordSpan(spanOfMessage(message))
    return message
  }

  /** One attempt: the request with `fast` (or none), followed to its final message and then recorded. */
  async function attempt<T>(
    send: StreamFn,
    input: StructuredCallInput<T>,
    model: Model<Api>,
    timeout: AbortSignal,
    fast: FastTier | undefined,
    onToolCallStart?: (name: string) => void,
    withPartial = false
  ): Promise<AssistantMessage> {
    const [context, options] = requestOf(input, model, timeout, fast)
    const times: RequestTimes = { startedAt: new Date(), firstTokenAt: undefined }
    return recordedMessage(
      send(model, context, options),
      input,
      times,
      onToolCallStart,
      (message) => spanOf(input, model, context, fast, message, times),
      withPartial
    )
  }

  /**
   * One call's fast-tier choice: asks for the fast tier when the switch is on, and a fast call that failed
   * is retried once at the standard tier. Not the caller's abort and not our timeout: the provider refused
   * the fast tier, or failed in a way a standard call may not.
   */
  async function withFast(
    model: Model<Api>,
    signal: AbortSignal | undefined,
    timeout: AbortSignal,
    send: (fast: FastTier | undefined) => Promise<AssistantMessage>,
    onRetry?: () => void
  ): Promise<AssistantMessage> {
    const name = `${model.provider}/${model.id}`
    const fast = (await fastMode()) && !withoutFast.has(name) ? fastTierOf(model) : undefined
    const message = await send(fast)
    if (!fast || message.stopReason !== 'error' || signal?.aborted || timeout.aborted) return message
    withoutFast.add(name)
    log(
      `fast mode failed for ${name} (${oneLine(message.errorMessage)}); retrying at the standard tier and not asking for fast again until the server restarts`
    )
    onRetry?.()
    return send(undefined)
  }

  /** The final message of a call, asked at the fast tier when it is on, and retried once at the standard tier if that fails. */
  function answer<T>(
    input: StructuredCallInput<T>,
    model: Model<Api>,
    timeout: AbortSignal,
    onToolCallStart?: (name: string) => void,
    onRetry?: () => void,
    withPartial = false
  ): Promise<AssistantMessage> {
    return withFast(
      model,
      input.signal,
      timeout,
      (fast) => {
        let started = false
        const attemptCallback = onToolCallStart
          ? (name: string) => {
              if (started) return
              started = true
              onToolCallStart(name)
            }
          : undefined
        return attempt(stream, input, model, timeout, fast, attemptCallback, withPartial)
      },
      onRetry
    )
  }

  /**
   * The model a call runs with: the one it named for itself, else its step's own model when steps have
   * models, else the chosen one.
   */
  const modelOf = async (input: {
    step?: string | undefined
    model?: string | undefined
  }): Promise<Model<Api> | undefined> => {
    if (input.model !== undefined) {
      return modelById ? modelById(input.model) : modelFor?.(input.model)
    }
    return input.step && modelFor ? modelFor(input.step) : getModel()
  }

  /** The error when a call has no usable model. */
  function noModel(input: { model?: string }): Error {
    if (input.model !== undefined) {
      return new Problem('no_model', `Model ${input.model} is not available`)
    }
    return new Error('Choose a model on the Provider screen first')
  }

  /** One structured call: the model forced to submit its answer, validated against `input.schema`. */
  async function structured<T>(input: StructuredCallInput<T>, withRounds = false): Promise<T> {
    const { schema } = input
    const model = await usableModel(input)

    const timeout = AbortSignal.timeout(timeoutMs)
    const onToolCallStart = withRounds
      ? (name: string) => {
          if (name === SUBMIT) input.onStepProgress?.({ type: 'answer-start' })
        }
      : undefined
    const onRetry = withRounds ? () => input.onStepProgress?.({ type: 'round-start' }) : undefined
    if (withRounds) input.onStepProgress?.({ type: 'round-start' })
    try {
      // Pi's events arrive as the provider sends them; the final message is the same one `complete` returned.
      const message = await answer(input, model, timeout, onToolCallStart, onRetry, withRounds)
      const parsed = parseSubmitted(schema, submittedArguments(message, model, timeout.aborted, timeoutMs))
      if (withRounds) input.onStepProgress?.({ type: 'round-end', outcome: 'ok', answer: true })
      return parsed
    } catch (error) {
      if (withRounds) input.onStepProgress?.({ type: 'round-end', outcome: 'error', answer: false })
      throw error
    }
  }

  return {
    structuredCall: structured,

    async callWithTools(input) {
      if (input.tools.length === 0) {
        return { answer: await structured(input, true), toolCalls: [] }
      }
      const model = await usableModel(input)
      const timeout = AbortSignal.timeout(timeoutMs)
      const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout
      return runToolAgent(input, {
        model,
        signal,
        timeout,
        timeoutMs,
        ...(recorder ? { recorder } : {}),
        request: (context, options, forceSubmit) => {
          const toolChoice = forceSubmit ? forcedToolChoice(model) : undefined
          input.onStepProgress?.({ type: 'round-start' })
          return withFast(
            model,
            input.signal,
            timeout,
            async (fast) => {
              const times: RequestTimes = { startedAt: new Date(), firstTokenAt: undefined }
              let answerStarted = false
              const onToolCallStart = (name: string) => {
                if (name !== SUBMIT || answerStarted) return
                answerStarted = true
                input.onStepProgress?.({ type: 'answer-start' })
              }
              const providerOptions = {
                ...options,
                ...(toolChoice === undefined ? {} : { toolChoice }),
                ...(fast ?? {})
              } as ProviderStreamOptions
              return recordedMessage(
                stream(model, context, providerOptions),
                input,
                times,
                onToolCallStart,
                (message) => agentSpanOf(input, model, context, fast, message, times),
                true
              )
            },
            () => input.onStepProgress?.({ type: 'round-start' })
          ).then(
            (message) => {
              const failed = message.stopReason === 'error' || message.stopReason === 'aborted'
              input.onStepProgress?.({
                type: 'round-end',
                outcome: failed ? 'error' : 'ok',
                answer: !failed && answeredInRound(message, forceSubmit)
              })
              return message
            },
            (error: unknown) => {
              input.onStepProgress?.({ type: 'round-end', outcome: 'error', answer: false })
              throw error
            }
          )
        }
      })
    },

    async imageSupport(step) {
      const model = await modelOf({ step })
      return { supported: model !== undefined && readsImages(model), model: model?.name }
    }
  }
}
