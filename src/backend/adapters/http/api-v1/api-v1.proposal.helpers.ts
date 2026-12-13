import type { OpenAPIHono } from '@hono/zod-openapi'
import { streamSSE } from 'hono/streaming'
import { Problem } from '../../../analysis/errors'
import type { ProposalEvent } from '../../../profile/profile-proposal'
import { messageOf } from '../../../analysis/errors'
import { problem } from '../problem'
import { routes } from './api-v1.routes.schema'
import type { ApiV1Options } from './api-v1.types'

/** The `event:` name and JSON `data` of a stage or thinking event, as the stream sends them. */
function frameOf(event: ProposalEvent): { event: string; data: string } {
  return event.type === 'stage'
    ? { event: 'stage', data: JSON.stringify({ stage: event.stage }) }
    : { event: 'thinking', data: JSON.stringify({ text: event.text }) }
}

/** The `problem` event of whatever ended the proposal: a domain problem keeps its code. */
function problemFrame(error: unknown): { event: string; data: string } {
  const code = error instanceof Problem ? error.code : 'internal_error'
  return { event: 'problem', data: JSON.stringify({ code, detail: messageOf(error) }) }
}

/** Why images cannot go with a request: the chosen model does not read them, or none is chosen. */
function imagesReason(model: string | undefined): string {
  return model === undefined
    ? 'Choose a model on the Provider screen first.'
    : `The chosen model (${model}) does not read images. Choose another on the Provider screen to attach images.`
}

/** The profile proposal beyond the plain call: what the server can do, and the streamed proposal. */
export function registerProposalRoutes(
  api: OpenAPIHono,
  { proposals }: Pick<ApiV1Options, 'proposals'>
): void {
  api.openapi(routes.proposalCapabilities, async (c) => {
    const { supported, model } = await proposals.imageSupport()
    return c.json(
      {
        stream: true as const,
        images: supported,
        ...(supported ? {} : { imagesReason: imagesReason(model) })
      },
      200
    )
  })

  api.openapi(routes.streamProposal, async (c) => {
    const { documentId } = c.req.valid('param')
    const request = c.req.valid('json')
    // Before the stream opens, so an unknown document or a missing model is an ordinary problem response.
    const run = await proposals.prepare(documentId)
    if (request.images?.length) {
      const { supported, model } = await proposals.imageSupport()
      if (!supported) return problem(c, 400, 'validation_failed', imagesReason(model))
    }

    return streamSSE(c, async (stream) => {
      /** Stops the model call when the client goes away; the proposal is then nobody's. */
      const gone = new AbortController()
      stream.onAbort(() => gone.abort())
      /** Frames are written one after another, in the order the events happened. */
      let written: Promise<unknown> = Promise.resolve()
      const send = (frame: { event: string; data: string }) => {
        written = written.then(() => stream.writeSSE(frame)).catch(() => gone.abort())
      }
      try {
        const result = await run(request, { signal: gone.signal, onEvent: (event) => send(frameOf(event)) })
        send({ event: 'result', data: JSON.stringify(result) })
      } catch (error) {
        if (!gone.signal.aborted) send(problemFrame(error))
      }
      await written
    })
  })
}
