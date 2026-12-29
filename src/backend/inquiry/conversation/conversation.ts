import { randomUUID } from 'node:crypto'
import { Problem } from '../../analysis/errors'
import type { InquiryRepository } from '../../ports/inquiry-repository'
import type {
  InquiryAnswer,
  InquiryReply,
  InquiryRequest,
  InquiryThread,
  InquiryTurn
} from './conversation.types'

/**
 * Reads the first card once; follow-ups can supply a question, never substitute the original text.
 * The turn keeps the optional cited sources and tool activity only when they are non-empty, so a
 * question without tools answers and stores exactly as before.
 */
export function createConversation(
  repository: InquiryRepository,
  readiness: () => Promise<{ ready: true } | { ready: false; reason: string }>,
  ask: (
    thread: InquiryThread,
    question: string,
    signal?: AbortSignal,
    allowWeb?: boolean
  ) => Promise<InquiryAnswer>
) {
  return async (input: InquiryRequest, signal?: AbortSignal): Promise<InquiryReply> => {
    const thread: InquiryThread | undefined =
      'threadId' in input
        ? repository.get(input.threadId)
        : { id: randomUUID(), context: { card: input.card, surrounding: input.surrounding }, turns: [] }
    if (!thread) throw new Problem('not_found', 'Unknown editorial conversation.')
    const state = await readiness()
    if (!state.ready) throw new Problem('no_model', state.reason)
    signal?.throwIfAborted()
    const allowWeb = input.allowWeb === true
    const reply = await ask(thread, input.question, signal, allowWeb)
    signal?.throwIfAborted()
    const extra = {
      ...(reply.sources?.length ? { sources: reply.sources } : {}),
      ...(reply.activity?.length ? { activity: reply.activity } : {}),
      ...(!allowWeb && reply.webSuggested === true ? { webSuggested: true as const } : {})
    }
    const turn: InquiryTurn = { question: input.question, answer: reply.answer, ...extra }
    if (!repository.append(thread, turn)) {
      throw new Problem('conflict', 'The conversation changed while the investigator was answering.')
    }
    return { threadId: thread.id, answer: reply.answer, ...extra }
  }
}
