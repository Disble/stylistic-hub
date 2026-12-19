import { useCallback, useState } from 'react'
import { useServerLoad } from '../../server-ready'
import { previousRange, type PeriodRange } from '../period'
import type { BreakdownRows, Dimension, MetricsLoad, Overview } from './use-metrics.types'

/**
 * The totals, the chart's days and the document options for `range`, narrowed to one document when
 * `documentKey` is given. They are read again when either changes.
 */
export function useOverview(range: PeriodRange, documentKey: string | undefined): MetricsLoad<Overview> {
  const [overview, setOverview] = useState<Overview>()
  const load = useCallback(async (): Promise<Overview> => {
    const filter = { ...range, documentKey }
    const before = previousRange(range)
    const [totals, previous, series, documents] = await Promise.all([
      window.hub.observability.totals(filter),
      before ? window.hub.observability.totals({ ...before, documentKey }) : undefined,
      window.hub.observability.series(filter),
      window.hub.observability.breakdown({ ...range, by: 'document' })
    ])
    return { totals, previous, series, documents }
  }, [range, documentKey])
  const { waiting, error } = useServerLoad(load, setOverview)
  return { value: overview, waiting, error }
}

/** The rows of `range` split by `dimension`, narrowed to one document when `documentKey` is given. */
export function useBreakdown(
  range: PeriodRange,
  documentKey: string | undefined,
  dimension: Dimension
): MetricsLoad<BreakdownRows> {
  const [breakdown, setBreakdown] = useState<BreakdownRows>()
  const load = useCallback(
    async (): Promise<BreakdownRows> => ({
      dimension,
      rows: await window.hub.observability.breakdown({ ...range, documentKey, by: dimension })
    }),
    [range, documentKey, dimension]
  )
  const { waiting, error } = useServerLoad(load, setBreakdown)
  return { value: breakdown, waiting, error }
}
