import type { HubConnection, HubResponse } from '../hub-api.types'
import type { HubClient } from './hub-client.types'
import { hubCall } from '../hub-call'

/** The client of one connection; every failure rejects with a message a screen can show as it is. */
export function createHubClient(connection: HubConnection): HubClient {
  const send: HubClient['send'] = async (call, onData) => {
    try {
      return await hubCall(connection, call, onData)
    } catch (error) {
      // A refused connection to `localhost` is an AggregateError (IPv6 and IPv4) with an empty message.
      const reason =
        error instanceof Error
          ? error.message || (error as NodeJS.ErrnoException).code || error.name
          : String(error)
      throw new Error(
        reason === 'timeout'
          ? 'The hub server did not answer in time.'
          : `The hub server could not be reached (${reason}).`,
        { cause: error }
      )
    }
  }

  const parse: HubClient['parse'] = (response) => {
    try {
      return JSON.parse(response.body)
    } catch {
      return undefined
    }
  }

  const succeed: HubClient['succeed'] = <T>(response: HubResponse): T => {
    if (response.status >= 200 && response.status < 300) return parse(response) as T
    const body = parse(response)
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : undefined
    throw new Error(detail ?? `The hub server answered ${response.status}.`)
  }

  const read: HubClient['read'] = async (call, schema) => {
    const response = await send(call)
    succeed(response)
    const parsed = schema.safeParse(parse(response))
    if (!parsed.success) throw new Error('The hub server answered something this hub does not understand.')
    return parsed.data
  }

  return { send, parse, succeed, read }
}
