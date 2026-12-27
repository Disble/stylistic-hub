import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { errorMessage } from '../../hub-state'
import type { EditorPreview } from '../editor-state'
import type { PiImage } from '../image-prepare'
import { buildDiffView, keepEnding, markedLines } from '../profile-diff'
import { NEW_THREAD, PI_TAG, STALE_MESSAGE } from './use-pi-thread.constants'
import { earlier, requestText, withEarlier, withProgress, withStagesEnded } from './use-pi-thread.helpers'
import type { PiQuote, PiState, PiThread, Proposal } from './use-pi-thread.types'

/**
 * The exchange with Pi about one profile: a request goes out with the current text, the proposal comes
 * back as marked words in the editor, and the user keeps it (the text changes, still unsaved) or undoes it.
 * While a proposal is open the user can answer it: the follow-up carries the proposed text, and what Pi
 * returns replaces the proposal, still marked against the text before Pi's first change. The conversation
 * goes on after an answer is kept or undone, and each request tells Pi what was said before. Pi never saves.
 */
export function usePiThread(id: string, text: string, setText: (text: string) => void): PiState {
  const [thread, setThread] = useState<PiThread>(NEW_THREAD)
  const [history, setHistory] = useState<PiThread[]>([])
  const [proposal, setProposal] = useState<Proposal>()
  const [quote, setQuote] = useState<PiQuote>()
  const current = useRef(text)
  const nonce = useRef(0)
  const exchanges = useRef(0)

  useEffect(() => {
    current.current = text
  })

  const ask = useCallback(
    (message: string, images: PiImage[] = []) => {
      const origin = proposal?.before ?? current.current
      const sent = proposal?.markdown ?? current.current
      const quoted = quote?.text
      const past = thread.status === 'idle' ? history : [...history, earlier(thread)]
      exchanges.current += 1
      const exchange = exchanges.current
      // The request is on its way to the server: Pi is reading the profile until it says otherwise.
      const asked: PiThread = {
        ...NEW_THREAD,
        id: exchange,
        status: 'asking',
        request: message,
        quote: quoted,
        images,
        stages: [{ stage: 'reading', startedAt: Date.now() }]
      }
      /** The exchange as Pi's progress has made it so far. */
      let latest = asked
      setQuote(undefined)
      setHistory(past)
      setThread(asked)
      // With nothing new to offer, the open proposal stays and the exchange is only recorded.
      const settle = (result: Partial<PiThread>) =>
        setThread({ ...withStagesEnded(latest, Date.now()), ...result })
      window.hub.profiles
        .propose(id, sent, withEarlier(requestText(message, quoted), past), {
          ...(images.length ? { images: images.map(({ mimeType, data }) => ({ mimeType, data })) } : {}),
          onProgress: (progress) => {
            latest = withProgress(latest, progress, Date.now())
            // A newer request has taken the panel: this one's progress is nobody's now.
            if (exchanges.current === exchange) setThread(latest)
          }
        })
        .then((answer) => {
          if (current.current !== origin) return settle({ status: 'error', error: STALE_MESSAGE })
          const markdown = keepEnding(origin, answer.markdown)
          if (markdown === sent) return settle({ status: 'unchanged', summary: answer.summary })
          if (markdown === origin) setProposal(undefined)
          else {
            const exchangesSoFar = proposal?.exchanges ?? []
            setProposal({ before: origin, markdown, exchanges: [...exchangesSoFar, exchange] })
          }
          return settle({ status: markdown === origin ? 'unchanged' : 'proposal', summary: answer.summary })
        })
        .catch((reason: unknown) => settle({ status: 'error', error: errorMessage(reason) }))
    },
    [id, proposal, quote, thread, history]
  )

  const preview = useMemo<EditorPreview | undefined>(() => {
    if (!proposal) return undefined
    const view = buildDiffView(proposal.before, proposal.markdown)
    return { ...view, lines: markedLines(view.text, view.marks), tag: PI_TAG, tone: 'pi' }
  }, [proposal])

  /** Records what became of the exchanges `ids`, wherever they are in the conversation. */
  const mark = useCallback((ids: number[], result: Partial<PiThread>) => {
    const marked = (exchange: PiThread) => (ids.includes(exchange.id) ? { ...exchange, ...result } : exchange)
    setHistory((past) => past.map(marked))
    setThread(marked)
  }, [])

  const keep = useCallback(() => {
    if (!proposal || !preview) return
    setText(proposal.markdown)
    setProposal(undefined)
    mark(proposal.exchanges.slice(-1), { status: 'kept', changes: preview.lines.length })
  }, [proposal, preview, setText, mark])

  const undo = useCallback(() => {
    if (!proposal) return
    setProposal(undefined)
    mark(proposal.exchanges, { status: 'undone' })
  }, [proposal, mark])

  const addQuote = useCallback((picked: string) => {
    nonce.current += 1
    setQuote({ text: picked, nonce: nonce.current })
  }, [])

  const removeQuote = useCallback(() => setQuote(undefined), [])

  return { thread, history, preview, quote, ask, keep, undo, addQuote, removeQuote }
}
