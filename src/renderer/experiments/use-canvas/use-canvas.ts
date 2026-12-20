import { useCallback, useState } from 'react'
import type { CanvasCard } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { type ServerLoad, useServerLoad } from '../../server-ready'
import { usePoll } from '../use-poll'
import type { Canvas } from './use-canvas.types'

/**
 * The cards on the canvas of experiment `id`, read from the server, and the way to pick an option of a "Choose one"
 * card. While `live` (the canvas is open) the cards are read again every few seconds, so what the agent places or
 * changes appears by itself; a choice is stored and the cards read again at once.
 */
export function useCanvas(id: string, live: boolean): Canvas & { load: ServerLoad } {
  const [cards, setCards] = useState<CanvasCard[]>()
  const [error, setError] = useState<string>()
  const load = useServerLoad(
    useCallback(() => window.hub.experiments.canvas(id), [id]),
    setCards
  )
  usePoll(load.retry, live)
  const { retry } = load
  const choose = useCallback(
    (cardId: string, choice: string) => {
      setError(undefined)
      window.hub.experiments.choose(cardId, choice).then(retry, (reason: unknown) => {
        setError(errorMessage(reason))
        retry()
      })
    },
    [retry]
  )
  return { cards, choose, error, load }
}
