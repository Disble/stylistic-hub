import type { Api, AssistantMessage, Model } from '@earendil-works/pi-ai'
import type { LlmPort, StructuredCallInput } from '../../../ports/llm'
import { fastTierOf, type FastTier } from '../fast-tier'
import {
  follow,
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
}: PiLlmDeps): LlmPort {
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

  /** The final message of a call, asked at the fast tier when it is on, and retried once at the standard tier if that fails. */
  async function answer<T>(
    input: StructuredCallInput<T>,
    model: Model<Api>,
    timeout: AbortSignal
  ): Promise<AssistantMessage> {
    const name = `${model.provider}/${model.id}`
    const fast = (await fastMode()) && !withoutFast.has(name) ? fastTierOf(model) : undefined
    const message = await attempt(stream, input, model, timeout, fast)
    // Not the caller's abort and not our timeout: the provider refused the fast tier, or failed in a way a standard call may not.
    if (!fast || message.stopReason !== 'error' || input.signal?.aborted || timeout.aborted) return message
    withoutFast.add(name)
    log(
      `fast mode failed for ${name} (${oneLine(message.errorMessage)}); retrying at the standard tier and not asking for fast again until the server restarts`
    )
    return attempt(stream, input, model, timeout, undefined)
  }

  /** The model a call runs with: its step's own model when it names a step and steps have models, else the chosen one. */
  const modelOf = (step: string | undefined) => (step && modelFor ? modelFor(step) : getModel())

  return {
    async structuredCall(input) {
      const { schema, images } = input
      const model = await modelOf(input.step)
      if (!model) throw new Error('Choose a model on the Provider screen first')
      if (images?.length && !readsImages(model)) throw new Error(imagesRefusal(model))

      const timeout = AbortSignal.timeout(timeoutMs)
      // Pi's events arrive as the provider sends them; the final message is the same one `complete` returned.
      const message = await answer(input, model, timeout)
      return parseSubmitted(schema, submittedArguments(message, model, timeout.aborted, timeoutMs))
    },

    async imageSupport(step) {
      const model = await modelOf(step)
      return { supported: model !== undefined && readsImages(model), model: model?.name }
    }
  }
}
