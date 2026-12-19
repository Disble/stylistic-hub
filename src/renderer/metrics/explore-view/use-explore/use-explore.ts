import { useCallback, useEffect, useMemo, useState } from 'react'
import { errorMessage } from '../../../hub-state'
import { useServerLoad } from '../../../server-ready'
import { OPTION_FIELDS, type FilterChip, type FilterOptions } from '../explore-filters'
import { appendPage, type ExploreList } from '../explore-lists'
import { PAGE_SIZE, SEARCH_DELAY_MS } from './use-explore.constants'
import { listQuery, readPage, totalsFilter } from './use-explore.helpers'
import type { ExploreLoad, ExploreSort, Loaded } from './use-explore.types'

/** `value`, as it stood `delay` milliseconds ago: it follows what the author types once they pause. */
export function useDebounced(value: string, delay = SEARCH_DELAY_MS): string {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/**
 * The first page of `list` for the chips, the search and the order, and the totals of what they match; read again
 * when any of them changes. `showMore` adds the next page to the rows.
 */
export function useExploreList(
  list: ExploreList,
  chips: FilterChip[],
  search: string,
  sort: ExploreSort
): ExploreLoad {
  const query = useMemo(() => listQuery(list, chips, search, sort), [list, chips, search, sort])
  const [loaded, setLoaded] = useState<Loaded>()
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string>()
  const load = useCallback(async (): Promise<Loaded> => {
    const filter = totalsFilter(list, query)
    const [page, totals] = await Promise.all([
      readPage(list, query, PAGE_SIZE, 0),
      filter ? window.hub.observability.totals(filter) : undefined
    ])
    return { list, query, page, totals }
  }, [list, query])
  const onLoaded = useCallback((value: Loaded) => {
    setLoaded(value)
    setMoreError(undefined)
  }, [])
  const { waiting, error } = useServerLoad(load, onLoaded)

  const showMore = useCallback(async () => {
    // Show more is only offered under rows that were loaded.
    const from = loaded!
    setLoadingMore(true)
    try {
      const next = await readPage(from.list, from.query, PAGE_SIZE, from.page.items.length)
      // The author may have changed a filter while the page was on its way: it belongs to the old rows.
      setLoaded((current) =>
        current?.query === from.query ? { ...current, page: appendPage(current.page, next) } : current
      )
      setMoreError(undefined)
    } catch (reason) {
      setMoreError(errorMessage(reason))
    } finally {
      setLoadingMore(false)
    }
  }, [loaded])

  return {
    page: loaded?.page,
    totals: loaded?.totals,
    waiting,
    error,
    showMore: () => void showMore(),
    loadingMore,
    moreError
  }
}

/** The values the record has for the fields that take one of its rows, from a breakdown over the whole record. */
export function useFilterOptions(): { options: FilterOptions; error: string | undefined } {
  const [options, setOptions] = useState<FilterOptions>({})
  const load = useCallback(async (): Promise<FilterOptions> => {
    const rows = await Promise.all(
      OPTION_FIELDS.map((field) => window.hub.observability.breakdown({ by: field }))
    )
    return Object.fromEntries(OPTION_FIELDS.map((field, index) => [field, rows[index]])) as FilterOptions
  }, [])
  const { error } = useServerLoad(load, setOptions)
  return { options, error }
}
