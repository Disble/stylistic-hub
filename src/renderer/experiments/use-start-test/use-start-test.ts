import { useCallback, useState } from 'react'
import { errorMessage } from '../../hub-state'
import type { StartTest } from './use-start-test.types'

/**
 * Starts planned tests through the bridge, the one call that spends. A test asked for stays `asked` until the
 * server refuses it, so a second click on the same button cannot ask twice; `onStarted` runs when the server
 * answered, and the page reads the experiment again.
 */
export function useStartTest(onStarted: () => void): StartTest {
  const [asked, setAsked] = useState<ReadonlySet<string>>(new Set())
  const [error, setError] = useState<string>()
  const start = useCallback(
    (testId: string) => {
      setError(undefined)
      setAsked((before) => new Set(before).add(testId))
      window.hub.experiments.startTest(testId).then(onStarted, (reason: unknown) => {
        setError(errorMessage(reason))
        setAsked((before) => {
          const after = new Set(before)
          after.delete(testId)
          return after
        })
        onStarted()
      })
    },
    [onStarted]
  )
  return { start, asked, error }
}
