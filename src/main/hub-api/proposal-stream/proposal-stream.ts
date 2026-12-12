import { createParser } from 'eventsource-parser'
import type { ProposalProgress } from '../../../shared/bridge'
import { jsonOf } from './proposal-stream.helpers'
import { FrameSchema } from './proposal-stream.schema'
import type { StreamOutcome } from './proposal-stream.types'

/**
 * Reads a proposal's event stream: `feed` takes the text as it arrives and `onProgress` hears each stage and
 * piece of thinking in order. A frame this hub does not know is skipped, so a newer server may add events
 * without breaking an older hub. `outcome` is what the stream ended with, once it has ended.
 */
export function readProposalStream(onProgress: ((progress: ProposalProgress) => void) | undefined) {
  const outcome: StreamOutcome = {}
  const parser = createParser({
    onEvent({ event, data }) {
      const frame = FrameSchema.safeParse({ event, data: jsonOf(data) })
      if (!frame.success) return
      switch (frame.data.event) {
        case 'stage':
          return onProgress?.({ type: 'stage', stage: frame.data.data.stage })
        case 'thinking':
          return onProgress?.({ type: 'thinking', text: frame.data.data.text })
        case 'result':
          outcome.result = frame.data.data
          return
        case 'problem':
          outcome.problem = frame.data.data.detail
      }
    }
  })
  return { feed: (text: string) => parser.feed(text), outcome }
}
