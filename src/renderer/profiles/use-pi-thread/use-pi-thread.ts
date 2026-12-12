import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { errorMessage } from '../../hub-state'
import type { EditorPreview } from '../editor-state'
import { buildDiffView, markedLines } from '../profile-diff'
import { NEW_THREAD, PI_TAG, STALE_MESSAGE } from './use-pi-thread.constants'
import type { PiState, PiThread } from './use-pi-thread.types'

/**
 * The exchange with Pi about one profile: a request goes out with the current text, the proposal comes
 * back as marked words in the editor, and the user keeps it (the text changes, still unsaved) or undoes it.
 * Pi never saves.
 */
export function usePiThread(id: string, text: string, setText: (text: string) => void): PiState {
  const [thread, setThread] = useState<PiThread>(NEW_THREAD)
  const [proposal, setProposal] = useState<{ before: string; markdown: string }>()
  const current = useRef(text)

  useEffect(() => {
    current.current = text
  })

  const ask = useCallback(
    (request: string) => {
      const before = current.current
      setProposal(undefined)
      setThread({ ...NEW_THREAD, status: 'asking', request })
      window.hub.profiles
        .propose(id, before, request)
        .then((answer) => {
          if (current.current !== before)
            return setThread({ ...NEW_THREAD, status: 'error', request, error: STALE_MESSAGE })
          if (answer.markdown === before)
            return setThread({ ...NEW_THREAD, status: 'unchanged', request, summary: answer.summary })
          setProposal({ before, markdown: answer.markdown })
          setThread({ ...NEW_THREAD, status: 'proposal', request, summary: answer.summary })
        })
        .catch((reason: unknown) =>
          setThread({ ...NEW_THREAD, status: 'error', request, error: errorMessage(reason) })
        )
    },
    [id]
  )

  const preview = useMemo<EditorPreview | undefined>(() => {
    if (!proposal) return undefined
    const view = buildDiffView(proposal.before, proposal.markdown)
    return { ...view, lines: markedLines(view.text, view.marks), tag: PI_TAG, tone: 'pi' }
  }, [proposal])

  const keep = useCallback(() => {
    if (!proposal || !preview) return
    setText(proposal.markdown)
    setProposal(undefined)
    setThread((t) => ({ ...t, status: 'kept', changes: preview.lines.length }))
  }, [proposal, preview, setText])

  const undo = useCallback(() => {
    setProposal(undefined)
    setThread(NEW_THREAD)
  }, [])

  return { thread, preview, ask, keep, undo }
}
