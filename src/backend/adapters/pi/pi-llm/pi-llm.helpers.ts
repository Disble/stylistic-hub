import type { Api, AssistantMessage, Model, Tool } from '@earendil-works/pi-ai'
import { z, type ZodType } from 'zod'
import { FORCED_TOOL_CHOICE, SUBMIT } from './pi-llm.constants'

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
