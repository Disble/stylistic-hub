import type { RunningAnalysis } from '../../../shared/bridge'
import { ANALYSES_PATH, CALL_TIMEOUT_MS } from '../hub-api.constants'
import type { HubConnection } from '../hub-api.types'
import { createHubClient } from '../hub-client'
import { RunningAnalysesSchema } from './analyses-api.schema'

/**
 * The analyses of API v1 (`/analyses`, docs/api.md) through the hub's HTTPS client. A server from before the
 * running list answers 404: that is no analysis running, so the canvas shows no live state.
 */
export function createAnalysesApi(connection: HubConnection) {
  const { send, parse, succeed } = createHubClient(connection)

  return {
    running: async (): Promise<RunningAnalysis[]> => {
      const response = await send({ path: `${ANALYSES_PATH}?status=running`, timeoutMs: CALL_TIMEOUT_MS })
      if (response.status === 404) return []
      succeed(response)
      const parsed = RunningAnalysesSchema.safeParse(parse(response))
      if (!parsed.success) throw new Error('The hub server answered something this hub does not understand.')
      return parsed.data.analyses
    }
  }
}
