import type { PipelineStep, PipelineView } from '../../../shared/bridge'
import { CALL_TIMEOUT_MS, PIPELINE_PATH } from '../hub-api.constants'
import type { HubConnection, HubResponse } from '../hub-api.types'
import { createHubClient } from '../hub-client'
import { PipelineSchema, PipelineStepSchema } from './pipeline-api.schema'

/**
 * The analysis pipeline of API v1 (`/pipeline`, docs/api.md) through the hub's HTTPS client. A server from before
 * it has no such routes: reading answers undefined, so the Workflow screen shows the pipeline read-only.
 */
export function createPipelineApi(connection: HubConnection) {
  const { send, parse, succeed } = createHubClient(connection)

  /** The checked body, or a sentence saying the answer is not one this hub knows. */
  const understood = <T>(parsed: { success: true; data: T } | { success: false }): T => {
    if (!parsed.success) throw new Error('The hub server answered something this hub does not understand.')
    return parsed.data
  }
  /** The pipeline from a successful answer. */
  const view = (response: HubResponse): PipelineView => {
    succeed(response)
    return understood(PipelineSchema.safeParse(parse(response)))
  }
  /** One step from a successful answer. */
  const savedStep = (response: HubResponse): PipelineStep => {
    succeed(response)
    return understood(PipelineStepSchema.safeParse(parse(response)))
  }

  return {
    get: async (): Promise<PipelineView | undefined> => {
      const response = await send({ path: PIPELINE_PATH, timeoutMs: CALL_TIMEOUT_MS })
      return response.status === 404 ? undefined : view(response)
    },
    setOption: async (step: string, option: string, value: unknown): Promise<PipelineStep> =>
      savedStep(
        await send({
          path: `${PIPELINE_PATH}/steps/${encodeURIComponent(step)}/options/${encodeURIComponent(option)}`,
          method: 'PUT',
          body: { value },
          timeoutMs: CALL_TIMEOUT_MS
        })
      ),
    clearModels: async (): Promise<PipelineView | undefined> => {
      const response = await send({
        path: `${PIPELINE_PATH}/models`,
        method: 'DELETE',
        timeoutMs: CALL_TIMEOUT_MS
      })
      return response.status === 404 ? undefined : view(response)
    }
  }
}
