import { useCallback, useState } from 'react'
import { errorMessage } from '../../hub-state'

/**
 * Ends the session of experiment `id`: the hub closes the experiment, and then `onFinished` runs. A refusal (the
 * experiment is already closed, the server is gone) is kept as `error` and the button is pressable again.
 */
export function useFinishSession(
  id: string,
  onFinished: () => void
): { finishing: boolean; error: string | undefined; finish: () => void } {
  const [finishing, setFinishing] = useState(false)
  const [error, setError] = useState<string>()
  const finish = useCallback(() => {
    setFinishing(true)
    setError(undefined)
    window.hub.experiments.close(id).then(onFinished, (reason: unknown) => {
      setError(errorMessage(reason))
      setFinishing(false)
    })
  }, [id, onFinished])
  return { finishing, error, finish }
}
