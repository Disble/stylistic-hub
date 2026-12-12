import type { ProfileProposal } from '../../../shared/bridge'
import type { HubResponse } from '../hub-api.types'
import { OLD_SERVER_IMAGES } from './proposal-stream.constants'
import { CapabilitiesSchema } from './proposal-stream.schema'
import type { ServerCapabilities, StreamOutcome } from './proposal-stream.types'

/** The JSON of a frame's data, or undefined when it is not JSON. */
export function jsonOf(data: string): unknown {
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}

/** The proposal a finished stream carries, or an error naming why it carries none. */
export function proposalOf(response: HubResponse, outcome: StreamOutcome): ProfileProposal {
  if (outcome.problem !== undefined) throw new Error(outcome.problem)
  if (!outcome.result) {
    throw new Error(`The hub server ended the answer without a result (it answered ${response.status}).`)
  }
  return outcome.result
}

/**
 * What the server's answer to the capabilities question means. A server from before the stream has no such
 * route (a 404 problem), and one that answers anything else this hub does not know streams nothing: the plain
 * proposal then serves, and images stay off.
 */
export function capabilitiesOf(response: HubResponse): ServerCapabilities {
  const parsed = CapabilitiesSchema.safeParse(response.status === 200 ? jsonOf(response.body) : undefined)
  if (!parsed.success) return { stream: false, images: false, imagesReason: OLD_SERVER_IMAGES }
  const { stream, images, imagesReason } = parsed.data
  return { stream, images, ...(imagesReason === undefined ? {} : { imagesReason }) }
}
