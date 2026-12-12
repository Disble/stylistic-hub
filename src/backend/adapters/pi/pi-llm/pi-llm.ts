import type { LlmPort } from '../../../ports/llm'
import {
  follow,
  imagesRefusal,
  parseSubmitted,
  readsImages,
  requestOf,
  submittedArguments
} from './pi-llm.helpers'
import type { PiLlmDeps } from './pi-llm.types'

/**
 * Structured output over Pi, streamed so the caller can follow the response: the answer schema becomes the parameters of a `submit` tool the model
 * is forced to call, and zod validates what it submits. Custom code: Pi has no structured-output
 * call (see docs/architecture.md).
 */
export function createPiLlm({ stream, getModel, timeoutMs = 180_000 }: PiLlmDeps): LlmPort {
  return {
    async structuredCall(input) {
      const { schema, images, onProgress } = input
      const model = await getModel()
      if (!model) throw new Error('Choose a model on the Provider screen first')
      if (images?.length && !readsImages(model)) throw new Error(imagesRefusal(model))

      const timeout = AbortSignal.timeout(timeoutMs)
      // Pi's events arrive as the provider sends them; the final message is the same one `complete` returned.
      const message = await follow(stream(model, ...requestOf(input, model, timeout)), onProgress)
      return parseSubmitted(schema, submittedArguments(message, model, timeout.aborted, timeoutMs))
    },

    async imageSupport() {
      const model = await getModel()
      return { supported: model !== undefined && readsImages(model), model: model?.name }
    }
  }
}
