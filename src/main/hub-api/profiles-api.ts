import type { HubBridge, ProfileDocument, ProfileProposal, SaveProfileResult } from '../../shared/bridge'
import { CALL_TIMEOUT_MS, PROPOSAL_TIMEOUT_MS } from './hub-api.constants'
import type { HubCall, HubConnection, HubResponse } from './hub-api.types'
import { hubCall } from './hub-call'

/**
 * The profiles area of the bridge, answered by API v1 (docs/api.md) through the hub's HTTPS client. Every
 * failure rejects with a message the Profiles screen can show as it is: the API's own `detail` for a problem,
 * a plain sentence when the server cannot be reached or does not answer.
 */
export function createProfilesApi(connection: HubConnection): HubBridge['profiles'] {
  /** Calls the API, turning a network failure into a sentence for the user. */
  const send = async (call: HubCall): Promise<HubResponse> => {
    try {
      return await hubCall(connection, call)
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

  /** The JSON of an answer, or undefined when the body is not JSON. */
  const parse = (response: HubResponse): unknown => {
    try {
      return JSON.parse(response.body)
    } catch {
      return undefined
    }
  }

  /** The `code` of a problem answer, when it carries one. */
  const codeOf = (response: HubResponse): unknown => {
    const body = parse(response)
    return typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined
  }

  /** The body of a successful answer; anything else rejects with the problem's `detail`. */
  const succeed = <T>(response: HubResponse): T => {
    if (response.status >= 200 && response.status < 300) return parse(response) as T
    const body = parse(response)
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : undefined
    throw new Error(detail ?? `The hub server answered ${response.status}.`)
  }

  /** The path of one document, with its id made safe for a URL. */
  const documentPath = (id: string) => `/api/v1/documents/${encodeURIComponent(id)}`

  /** One document as the API has it now. */
  const get = async (id: string) =>
    succeed<ProfileDocument>(await send({ path: documentPath(id), timeoutMs: CALL_TIMEOUT_MS }))

  return {
    list: async () =>
      succeed<{ documents: ProfileDocument[] }>(
        await send({ path: '/api/v1/documents', timeoutMs: CALL_TIMEOUT_MS })
      ).documents,
    get,
    save: async (id, markdown, expectedUpdatedAt) => {
      const response = await send({
        path: `${documentPath(id)}/profile`,
        method: 'PUT',
        body: { markdown, expectedUpdatedAt },
        timeoutMs: CALL_TIMEOUT_MS
      })
      if (response.status === 409 && codeOf(response) === 'conflict') {
        return { status: 'conflict', current: await get(id) }
      }
      const saved: SaveProfileResult = { status: 'saved', document: succeed<ProfileDocument>(response) }
      return saved
    },
    rename: async (id, title) =>
      succeed<ProfileDocument>(
        await send({
          path: `${documentPath(id)}/title`,
          method: 'PUT',
          body: { title },
          timeoutMs: CALL_TIMEOUT_MS
        })
      ),
    propose: async (id, markdown, request) =>
      succeed<ProfileProposal>(
        await send({
          path: `${documentPath(id)}/profile/proposal`,
          method: 'POST',
          body: { markdown, request },
          timeoutMs: PROPOSAL_TIMEOUT_MS
        })
      )
  }
}
