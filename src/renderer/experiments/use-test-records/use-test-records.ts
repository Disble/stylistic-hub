import { useCallback, useState } from 'react'
import { type ServerLoad, useServerLoad } from '../../server-ready'
import type { TestRecords } from './use-test-records.types'

/**
 * What the record holds of a test: the analysis it replayed, as the author's record keeps it, and what the replay
 * recorded, in the tests' record. Both are read once, since a finished test does not change.
 */
export function useTestRecords(testId: string, analysisId: string): TestRecords & { load: ServerLoad } {
  const [records, setRecords] = useState<TestRecords>({})
  const load = useServerLoad(
    useCallback(async () => {
      const [recorded, replay] = await Promise.all([
        window.hub.observability.analysis(analysisId),
        window.hub.experiments.testRecord(testId)
      ])
      return { recorded, replay }
    }, [analysisId, testId]),
    setRecords
  )
  return { ...records, load }
}
