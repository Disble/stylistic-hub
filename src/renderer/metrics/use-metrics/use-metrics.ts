import { useCallback, useState } from 'react'
import type { ObservabilityAuthor, ObservabilityBreakdownRow } from '../../../shared/bridge'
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

/** The documents of `range`, one row each: the options of a document filter. */
export function useDocuments(range: PeriodRange): MetricsLoad<ObservabilityBreakdownRow[]> {
  const [documents, setDocuments] = useState<ObservabilityBreakdownRow[]>()
  const load = useCallback(() => window.hub.observability.breakdown({ ...range, by: 'document' }), [range])
  const { waiting, error } = useServerLoad(load, setDocuments)
  return { value: documents, waiting, error }
}

/** What the author charts show for `range`, narrowed to one document when `documentKey` is given. */
export function useAuthor(
  range: PeriodRange,
  documentKey: string | undefined
): MetricsLoad<ObservabilityAuthor> {
  const [author, setAuthor] = useState<ObservabilityAuthor>()
  const load = useCallback(
    () => window.hub.observability.author({ ...range, documentKey }),
    [range, documentKey]
  )
  const { waiting, error } = useServerLoad(load, setAuthor)
  return { value: author, waiting, error }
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
