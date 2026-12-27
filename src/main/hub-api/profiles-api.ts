import type {
  HubBridge,
  ProfileDocument,
  ProfileProposal,
  ProposalImage,
  ProposeOptions,
  SaveProfileResult
} from '../../shared/bridge'
import { CALL_TIMEOUT_MS, CAPABILITIES_PATH, PROPOSAL_TIMEOUT_MS } from './hub-api.constants'
import type { HubConnection, HubResponse } from './hub-api.types'
import { createHubClient } from './hub-client'
import { capabilitiesOf, OLD_SERVER_IMAGES, proposalOf, readProposalStream } from './proposal-stream'

/**
 * The profiles area of the bridge, answered by API v1 (docs/api.md) through the hub's HTTPS client. Every
 * failure rejects with a message the Profiles screen can show as it is: the API's own `detail` for a problem,
 * a plain sentence when the server cannot be reached or does not answer.
 */
export function createProfilesApi(connection: HubConnection): HubBridge['profiles'] {
  const { send, parse, succeed } = createHubClient(connection)
  /** The running proposals that can be canceled, by request id. */
  const running = new Map<string, AbortController>()

  /** The `code` of a problem answer, when it carries one. */
  const codeOf = (response: HubResponse): unknown => {
    const body = parse(response)
    return typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined
  }

  /** The path of one document, with its id made safe for a URL. */
  const documentPath = (id: string) => `/api/v1/documents/${encodeURIComponent(id)}`

  /** What this server's proposal can do; a server from before the stream has no such route. */
  const capabilities = async (signal?: AbortSignal) =>
    capabilitiesOf(
      await send({ path: CAPABILITIES_PATH, timeoutMs: CALL_TIMEOUT_MS, ...(signal ? { signal } : {}) })
    )

  /** One document as the API has it now. */
  const get = async (id: string) =>
    succeed<ProfileDocument>(await send({ path: documentPath(id), timeoutMs: CALL_TIMEOUT_MS }))

  /** The proposal of a server with a stream: its stages come as it works, the answer at the end. */
  const proposeStreamed = async (
    id: string,
    markdown: string,
    request: string,
    images: ProposalImage[],
    onProgress: ProposeOptions['onProgress'],
    signal: AbortSignal
  ) => {
    const body = { markdown, request, ...(images.length > 0 ? { images } : {}) }
    const stream = readProposalStream(onProgress)
    const response = await send(
      {
        path: `${documentPath(id)}/profile/proposal/stream`,
        method: 'POST',
        body,
        timeoutMs: PROPOSAL_TIMEOUT_MS,
        deadlineMs: PROPOSAL_TIMEOUT_MS,
        signal
      },
      stream.feed
    )
    // A refusal before the stream (no document, no model) is an ordinary problem answer.
    if (response.status < 200 || response.status >= 300) return succeed<ProfileProposal>(response)
    return proposalOf(response, stream.outcome)
  }

  /** The proposal of an older server, which has no stream: one JSON answer at the end, reported as one step. */
  const proposePlain = async (
    id: string,
    markdown: string,
    request: string,
    images: ProposalImage[],
    onProgress: ProposeOptions['onProgress'],
    signal: AbortSignal
  ) => {
    // It would refuse pictures (its request is strict), so they are never sent to it.
    if (images.length > 0) throw new Error(OLD_SERVER_IMAGES)
    onProgress?.({ type: 'stage', stage: 'working' })
    return succeed<ProfileProposal>(
      await send({
        path: `${documentPath(id)}/profile/proposal`,
        method: 'POST',
        body: { markdown, request },
        timeoutMs: PROPOSAL_TIMEOUT_MS,
        signal
      })
    )
  }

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
    propose: async (id, markdown, request, options) => {
      const images = options?.images ?? []
      const requestId = options?.requestId
      const controller = new AbortController()
      const { signal } = controller
      if (requestId !== undefined) running.set(requestId, controller)
      try {
        const { stream: streams } = await capabilities(signal)
        return await (streams ? proposeStreamed : proposePlain)(
          id,
          markdown,
          request,
          images,
          options?.onProgress,
          signal
        )
      } catch (error) {
        // Without this the abort would read as a server that cannot be reached.
        if (signal.aborted) throw new Error('The request was canceled.', { cause: error })
        throw error
      } finally {
        if (requestId !== undefined) running.delete(requestId)
      }
    },
    cancelProposal: async (requestId) => running.get(requestId)?.abort(),
    capabilities: async () => {
      const { images, imagesReason } = await capabilities()
      return { images, ...(imagesReason === undefined ? {} : { imagesReason }) }
    }
  }
}
