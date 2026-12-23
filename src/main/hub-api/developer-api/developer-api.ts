import type { HubBridge } from '../../../shared/bridge'
import { AGENT_PATH, CALL_TIMEOUT_MS, DEVELOPER_PATH, MCP_PATH } from '../hub-api.constants'
import type { HubConnection } from '../hub-api.types'
import { createHubClient } from '../hub-client'
import { AgentActivitySchema, DeveloperSwitchesSchema } from './developer-api.schema'

/**
 * The developer switches (`/developer/switches`) and the agent's last request (`/observability/agent`) of API
 * v1, docs/api.md, as the bridge's `developer` area, through the hub's HTTPS client. The address of the MCP
 * endpoint and the token file are this hub's own, so they are added here.
 */
export function createDeveloperApi(connection: HubConnection, tokenFile: string): HubBridge['developer'] {
  const { send, parse, succeed } = createHubClient(connection)

  /** The body of a successful answer, which must be what `schema` says. */
  const answer = <T>(
    response: Parameters<typeof succeed>[0],
    schema: { safeParse(data: unknown): { success: true; data: T } | { success: false } }
  ): T => {
    succeed(response)
    const parsed = schema.safeParse(parse(response))
    if (!parsed.success) throw new Error('The hub server answered something this hub does not understand.')
    return parsed.data
  }

  return {
    get: async () =>
      answer(await send({ path: DEVELOPER_PATH, timeoutMs: CALL_TIMEOUT_MS }), DeveloperSwitchesSchema),
    set: async (change) =>
      answer(
        await send({ path: DEVELOPER_PATH, method: 'PUT', body: change, timeoutMs: CALL_TIMEOUT_MS }),
        DeveloperSwitchesSchema
      ),
    agent: async () => {
      const { lastRequestAt } = answer(
        await send({ path: AGENT_PATH, timeoutMs: CALL_TIMEOUT_MS }),
        AgentActivitySchema
      )
      return { address: `https://localhost:${connection.port}${MCP_PATH}`, tokenFile, lastRequestAt }
    }
  }
}
