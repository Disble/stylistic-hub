import type { Api, AssistantMessage, Model, ProviderStreamOptions } from '@earendil-works/pi-ai'
import type { StructuredCallInput, ToolLlmPort } from '../../../ports/llm'
import { fastTierOf, type FastTier } from '../fast-tier'
import { runToolAgent } from './agent'
import {
  agentSpanOf,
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
  timeoutMs = 180_000,
  fastMode = () => false,
  log = (message) => console.error(`backend: ${message}`),
  recorder
}: PiLlmDeps): ToolLlmPort {
  /** The `provider/id` of every model whose fast call failed; they go out at the standard tier from then on. */
  const withoutFast = new Set<string>()

  /** One attempt: the request with `fast` (or none), followed to its final message and then recorded. */
  async function attempt<T>(
    send: StreamFn,
    input: StructuredCallInput<T>,
    model: Model<Api>,
    timeout: AbortSignal,
    fast: FastTier | undefined
  ): Promise<AssistantMessage> {
    const [context, options] = requestOf(input, model, timeout, fast)
    const times: RequestTimes = { startedAt: new Date(), firstTokenAt: undefined }
    const message = await follow(send(model, context, options), input.onProgress, () => {
      times.firstTokenAt ??= new Date()
    })
    await recorder?.recordSpan(spanOf(input, model, context, fast, message, times))
    return message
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
    send: (fast: FastTier | undefined) => Promise<AssistantMessage>
  ): Promise<AssistantMessage> {
    const name = `${model.provider}/${model.id}`
    const fast = (await fastMode()) && !withoutFast.has(name) ? fastTierOf(model) : undefined
    const message = await send(fast)
    if (!fast || message.stopReason !== 'error' || signal?.aborted || timeout.aborted) return message
    withoutFast.add(name)
    log(
      `fast mode failed for ${name} (${oneLine(message.errorMessage)}); retrying at the standard tier and not asking for fast again until the server restarts`
    )
    return send(undefined)
  }

  /** The final message of a call, asked at the fast tier when it is on, and retried once at the standard tier if that fails. */
  function answer<T>(
    input: StructuredCallInput<T>,
    model: Model<Api>,
    timeout: AbortSignal
  ): Promise<AssistantMessage> {
    return withFast(model, input.signal, timeout, (fast) => attempt(stream, input, model, timeout, fast))
  }

  /** The model a call runs with: its step's own model when it names a step and steps have models, else the chosen one. */
  const modelOf = (step: string | undefined) => (step && modelFor ? modelFor(step) : getModel())

  /** One structured call: the model forced to submit its answer, validated against `input.schema`. */
  async function structured<T>(input: StructuredCallInput<T>): Promise<T> {
    const { schema, images } = input
    const model = await modelOf(input.step)
    if (!model) throw new Error('Choose a model on the Provider screen first')
    if (images?.length && !readsImages(model)) throw new Error(imagesRefusal(model))

    const timeout = AbortSignal.timeout(timeoutMs)
    // Pi's events arrive as the provider sends them; the final message is the same one `complete` returned.
    const message = await answer(input, model, timeout)
    return parseSubmitted(schema, submittedArguments(message, model, timeout.aborted, timeoutMs))
  }

  return {
    structuredCall: structured,

    async callWithTools(input) {
      if (input.tools.length === 0) {
        return { answer: await structured(input), toolCalls: [] }
      }
      const { images } = input
      const model = await modelOf(input.step)
      if (!model) throw new Error('Choose a model on the Provider screen first')
      if (images?.length && !readsImages(model)) throw new Error(imagesRefusal(model))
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
          return withFast(model, input.signal, timeout, async (fast) => {
            const times: RequestTimes = { startedAt: new Date(), firstTokenAt: undefined }
            const providerOptions = {
              ...options,
              ...(toolChoice === undefined ? {} : { toolChoice }),
              ...(fast ?? {})
            } as ProviderStreamOptions
            const message = await follow(stream(model, context, providerOptions), input.onProgress, () => {
              times.firstTokenAt ??= new Date()
            })
            await recorder?.recordSpan(agentSpanOf(input, model, context, fast, message, times))
            return message
          })
        }
      })
    },

    async imageSupport(step) {
      const model = await modelOf(step)
      return { supported: model !== undefined && readsImages(model), model: model?.name }
    }
  }
}
