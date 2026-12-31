import { randomUUID } from 'node:crypto'
import { Problem } from '../../analysis/errors'
import type { InquiryRepository } from '../../ports/inquiry-repository'
import type { InquiryProgressState } from '../progress'
import type {
  InquiryAnswer,
  InquiryCallOptions,
  InquiryConversation,
  InquiryConversationOptions,
  InquiryReply,
  InquiryRequest,
  InquiryThread,
  InquiryTurn
} from './conversation.types'

/**
 * Reads the first card once; follow-ups can supply a question, never substitute the original text.
 * The turn keeps the optional cited sources, tool activity and steps only when they are non-empty, so a
 * question without tools answers and stores exactly as before. A question model applies to that question
 * only, and live steps are removed when it ends or fails.
 */
export function createConversation(
  repository: InquiryRepository,
  readiness: () => Promise<{ ready: true } | { ready: false; reason: string }>,
  ask: (
    thread: InquiryThread,
    question: string,
    signal?: AbortSignal,
    allowWeb?: boolean,
    options?: InquiryCallOptions
  ) => Promise<InquiryAnswer>,
  options: InquiryConversationOptions = {}
): InquiryConversation {
  const active = new Map<string, AbortController>()
  const converse = async (input: InquiryRequest, callerSignal?: AbortSignal): Promise<InquiryReply> => {
    const progressId = input.progressId
    const tracker = options.progress
    const ownedId = progressId !== undefined && !active.has(progressId) ? progressId : undefined
    let controller: AbortController | undefined
    if (ownedId !== undefined) {
      controller = new AbortController()
      active.set(ownedId, controller)
      tracker?.clearAll(ownedId)
    }
    const signal =
      controller === undefined
        ? callerSignal
        : callerSignal
          ? AbortSignal.any([callerSignal, controller.signal])
          : controller.signal
    try {
      const thread: InquiryThread | undefined =
        'threadId' in input
          ? repository.get(input.threadId)
          : { id: randomUUID(), context: { card: input.card, surrounding: input.surrounding }, turns: [] }
      if (!thread) throw new Problem('not_found', 'Unknown editorial conversation.')
      const model = input.model
      if (model === undefined) {
        const state = await readiness()
        if (!state.ready) throw new Problem('no_model', state.reason)
      } else {
        const models = (await options.models?.()) ?? []
        if (!models.some((candidate) => candidate.id === model)) {
          throw new Problem('no_model', `The model ${model} is not available.`)
        }
      }
      signal?.throwIfAborted()
      const allowWeb = input.allowWeb === true
      const alternatives = input.alternatives === true
      const currentText = 'threadId' in input ? input.currentText : undefined
      const report =
        progressId === undefined
          ? undefined
          : ownedId === undefined
            ? () => {}
            : (state: InquiryProgressState) => tracker?.set(ownedId, 'steps', 0, state)
      const callOptions: InquiryCallOptions = {
        ...(model === undefined ? {} : { model }),
        ...(alternatives ? { alternatives: true as const } : {}),
        ...(currentText === undefined ? {} : { currentText }),
        ...(report ? { onProgress: report } : {})
      }
      const hasCallOptions =
        callOptions.model !== undefined ||
        callOptions.alternatives !== undefined ||
        callOptions.currentText !== undefined ||
        callOptions.onProgress !== undefined
      const startedAt = Date.now()
      try {
        const reply = await (hasCallOptions
          ? ask(thread, input.question, signal, allowWeb, callOptions)
          : ask(thread, input.question, signal, allowWeb))
        signal?.throwIfAborted()
        const steps = progressId === undefined ? undefined : reply.steps
        const extra = {
          ...(alternatives && reply.alternatives ? { alternatives: reply.alternatives } : {}),
          ...(reply.sources?.length ? { sources: reply.sources } : {}),
          ...(reply.activity?.length ? { activity: reply.activity } : {}),
          ...(!allowWeb && reply.webSuggested === true ? { webSuggested: true as const } : {}),
          ...(steps !== undefined
            ? {
                steps,
                elapsedMs: reply.elapsedMs ?? Math.max(0, Date.now() - startedAt)
              }
            : {})
        }
        const turn: InquiryTurn = { question: input.question, answer: reply.answer, ...extra }
        if (!repository.append(thread, turn)) {
          throw new Problem('conflict', 'The conversation changed while the investigator was answering.')
        }
        return { threadId: thread.id, answer: reply.answer, ...extra }
      } catch (error) {
        if (error instanceof Problem) throw error
        if (
          model !== undefined &&
          error instanceof Error &&
          error.message === `Model ${model} is not available`
        ) {
          throw new Problem('no_model', error.message)
        }
        const code = options.classifyProviderError?.(error)
        if (code !== undefined) {
          console.error(`backend: inquiry provider failure (${code})`, error)
          throw new Problem(
            code,
            code === 'quota'
              ? 'The model provider’s quota or usage limit is exhausted.'
              : 'The hub could not reach the model provider, or the connection dropped.'
          )
        }
        throw error
      }
    } finally {
      if (ownedId !== undefined) {
        active.delete(ownedId)
        tracker?.clearAll(ownedId)
      }
    }
  }
  return Object.assign(converse, {
    stop(progressId: string): void {
      active.get(progressId)?.abort()
    }
  })
}
