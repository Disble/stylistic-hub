import type { FastModeState } from '../../../shared/bridge'
import { CALL_TIMEOUT_MS, FAST_MODE_PATH } from '../hub-api.constants'
import { FastModeSchema } from './fast-mode-api.schema'
import type { HubConnection } from '../hub-api.types'
import { createHubClient } from '../hub-client'

/**
 * The fast-mode switch of API v1 (`/preferences/fast-mode`, docs/api.md) through the hub's HTTPS client. A
 * server from before the switch has no such route: reading it answers undefined, so the screen shows no switch.
 */
export function createFastModeApi(connection: HubConnection) {
  const { send, parse, succeed } = createHubClient(connection)

  /** The switch from a successful answer, or a sentence saying the answer is not the one this hub knows. */
  const stateOf = (response: Parameters<typeof succeed>[0]): FastModeState => {
    succeed(response)
    const state = FastModeSchema.safeParse(parse(response))
    if (!state.success) throw new Error('The hub server answered something this hub does not understand.')
    return state.data
  }

  return {
    get: async (): Promise<FastModeState | undefined> => {
      const response = await send({ path: FAST_MODE_PATH, timeoutMs: CALL_TIMEOUT_MS })
      return response.status === 404 ? undefined : stateOf(response)
    },
    set: async (enabled: boolean): Promise<FastModeState> =>
      stateOf(
        await send({ path: FAST_MODE_PATH, method: 'PUT', body: { enabled }, timeoutMs: CALL_TIMEOUT_MS })
      )
  }
}
