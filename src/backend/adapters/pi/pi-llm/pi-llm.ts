import type { ProviderStreamOptions, Tool } from '@earendil-works/pi-ai'
import { randomUUID } from 'node:crypto'
import type { LlmPort } from '../../../ports/llm'
import { SUBMIT } from './pi-llm.constants'
import { forcedToolChoice, parametersOf, parseSubmitted, submittedArguments } from './pi-llm.helpers'
import type { PiLlmDeps } from './pi-llm.types'

/**
 * Structured output over Pi: the answer schema becomes the parameters of a `submit` tool the model
 * is forced to call, and zod validates what it submits. Custom code: Pi has no structured-output
 * call (see docs/architecture.md).
 */
export function createPiLlm({ complete, getModel, timeoutMs = 180_000 }: PiLlmDeps): LlmPort {
  return {
    async structuredCall({ system, prompt, schema, temperature, signal }) {
      const model = await getModel()
      if (!model) throw new Error('Choose a model on the Provider screen first')

      const tool: Tool = {
        name: SUBMIT,
        description: 'Submit your final answer. Call this exactly once.',
        parameters: parametersOf(schema),
        constrainedSampling: { type: 'json_schema', strict: 'prefer' }
      }
      const toolChoice = forcedToolChoice(model)
      const timeout = AbortSignal.timeout(timeoutMs)
      const message = await complete(
        model,
        {
          systemPrompt: `${system}\n\nAnswer only by calling the ${SUBMIT} tool.`,
          messages: [{ role: 'user', content: prompt, timestamp: Date.now() }],
          tools: [tool]
        },
        {
          ...(temperature === undefined ? {} : { temperature }),
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          // Each call is its own conversation. OpenCode refuses a request without one (Pi turns it
          // into x-opencode-session); other providers use it only for cache affinity.
          sessionId: randomUUID(),
          ...(toolChoice === undefined ? {} : { toolChoice })
        } as ProviderStreamOptions
      )

      return parseSubmitted(schema, submittedArguments(message, model, timeout.aborted, timeoutMs))
    }
  }
}
