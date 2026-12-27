import { useCallback, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { errorMessage } from '../../hub-state'
import type { EditorPreview } from '../editor-state'
import type { PiImage } from '../image-prepare'
import { buildDiffView, keepEnding, markedLines } from '../profile-diff'
import { NEW_THREAD, PI_TAG, STALE_MESSAGE } from './use-pi-thread.constants'
import {
  earlier,
  requestText,
  sessionFor,
  withEarlier,
  withProgress,
  withStagesEnded
} from './use-pi-thread.helpers'
import type { PiState, PiThread, Proposal } from './use-pi-thread.types'

/** One conversation per profile. A follow-up revises the open proposal, never the saved document. */
export function usePiThread(id: string, text: string | undefined, setText: (text: string) => void): PiState {
  const session = useMemo(() => sessionFor(id), [id])
  const { thread, history, proposal, quote, pending } = useSyncExternalStore(session.subscribe, session.read)
  const nonce = useRef(0)

  // Reopening a profile can load different text. Never put an old diff over the new document.
  useLayoutEffect(() => {
    const origin = pending?.origin ?? proposal?.before
    if (text === undefined || origin === undefined || text === origin) return
    const expire = (turn: PiThread): PiThread =>
      proposal?.exchanges.includes(turn.id) ? { ...turn, status: 'expired' } : turn
    session.update({
      proposal: undefined,
      pending: undefined,
      history: history.map(expire),
      thread: pending
        ? { ...withStagesEnded(thread, Date.now()), status: 'error', error: STALE_MESSAGE }
        : expire(thread)
    })
    if (pending) void window.hub.profiles.cancelProposal(pending.id).catch(() => undefined)
  }, [session, text, proposal, pending, thread, history])

  const ask = useCallback(
    (message: string, images: PiImage[] = []) => {
      const before = session.read()
      if (before.pending || text === undefined) return
      const origin = proposal?.before ?? text
      const sent = proposal?.markdown ?? text
      const quoted = quote?.text
      const past = thread.status === 'idle' ? history : [...history, earlier(thread)]
      const requestId = crypto.randomUUID()
      const exchange = thread.id + 1
      let latest: PiThread = {
        ...NEW_THREAD,
        id: exchange,
        status: 'asking',
        request: message,
        quote: quoted,
        images,
        stages: [{ stage: 'reading', startedAt: Date.now() }]
      }
      session.update({
        quote: undefined,
        history: past,
        thread: latest,
        pending: { id: requestId, before, origin }
      })
      // A canceled request may still answer, even after the same message was sent again.
      const active = () => session.read().pending?.id === requestId
      const settle = (result: Partial<PiThread>, next: Proposal | undefined) => {
        if (active())
          session.update({
            thread: { ...withStagesEnded(latest, Date.now()), ...result },
            pending: undefined,
            proposal: next
          })
      }
      window.hub.profiles
        .propose(id, sent, withEarlier(requestText(message, quoted), past), {
          requestId,
          ...(images.length ? { images: images.map(({ mimeType, data }) => ({ mimeType, data })) } : {}),
          onProgress: (progress) => {
            if (!active()) return
            latest = withProgress(latest, progress, Date.now())
            session.update({ thread: latest })
          }
        })
        .then((answer) => {
          const markdown = keepEnding(origin, answer.markdown)
          if (markdown === sent) return settle({ status: 'unchanged', summary: answer.summary }, proposal)
          const next =
            markdown === origin
              ? undefined
              : { before: origin, markdown, exchanges: [...(proposal?.exchanges ?? []), exchange] }
          settle({ status: next ? 'proposal' : 'unchanged', summary: answer.summary }, next)
        })
        .catch((reason: unknown) => settle({ status: 'error', error: errorMessage(reason) }, proposal))
    },
    [session, id, text, proposal, quote, thread, history]
  )

  const cancel = useCallback(() => {
    if (!pending) return
    session.update({ ...pending.before, pending: undefined })
    void window.hub.profiles.cancelProposal(pending.id).catch(() => undefined)
  }, [pending, session])

  const preview = useMemo<EditorPreview | undefined>(() => {
    if (!proposal || text === undefined) return undefined
    const view = buildDiffView(proposal.before, proposal.markdown)
    return { ...view, lines: markedLines(view.text, view.marks), tag: PI_TAG, tone: 'pi' }
  }, [proposal, text])

  const mark = useCallback(
    (ids: number[], result: Partial<PiThread>) => {
      const marked = (exchange: PiThread) =>
        ids.includes(exchange.id) ? { ...exchange, ...result } : exchange
      const current = session.read()
      session.update({
        history: current.history.map(marked),
        thread: marked(current.thread),
        proposal: undefined
      })
    },
    [session]
  )

  const keep = useCallback(() => {
    if (!proposal || !preview) return
    setText(proposal.markdown)
    mark(proposal.exchanges.slice(-1), { status: 'kept', changes: preview.lines.length })
  }, [proposal, preview, setText, mark])

  const undo = useCallback(() => {
    if (!proposal) return
    cancel()
    mark(proposal.exchanges, { status: 'undone' })
  }, [proposal, mark, cancel])

  const addQuote = useCallback(
    (picked: string) => {
      nonce.current += 1
      session.update({ quote: { text: picked, nonce: nonce.current } })
    },
    [session]
  )
  const removeQuote = useCallback(() => session.update({ quote: undefined }), [session])

  const newChat = useCallback(() => {
    const current = session.read()
    if (current.pending || current.proposal) return
    session.update({ thread: NEW_THREAD, history: [], quote: undefined })
  }, [session])

  return { thread, history, preview, quote, ask, cancel, keep, undo, addQuote, removeQuote, newChat }
}
