import { randomUUID } from 'node:crypto'
import { Problem } from '../../analysis/errors'
import type { InquiryRepository } from '../../ports/inquiry-repository'
import type { InquiryRequest, InquiryThread } from './conversation.types'

/** Read the first card once. Follow-ups can supply a question, never substitute the original text. */
export function createConversation(
  repository: InquiryRepository,
  readiness: () => Promise<{ ready: true } | { ready: false; reason: string }>,
  ask: (thread: InquiryThread, question: string, signal?: AbortSignal) => Promise<string>
) {
  return async (input: InquiryRequest, signal?: AbortSignal) => {
    const thread: InquiryThread | undefined =
      'threadId' in input
        ? repository.get(input.threadId)
        : { id: randomUUID(), context: { card: input.card, surrounding: input.surrounding }, turns: [] }
    if (!thread) throw new Problem('not_found', 'Unknown editorial conversation.')
    const state = await readiness()
    if (!state.ready) throw new Problem('no_model', state.reason)
    signal?.throwIfAborted()
    const answer = await ask(thread, input.question, signal)
    signal?.throwIfAborted()
    if (!repository.append(thread, { question: input.question, answer })) {
      throw new Problem('conflict', 'The conversation changed while the investigator was answering.')
    }
    return { threadId: thread.id, answer }
  }
}
