import type { ObservabilityFilter } from '../../../../shared/bridge'
import { chipsQuery, type FilterChip } from '../explore-filters'
import type { ExploreList, ExplorePage } from '../explore-lists'
import { COMMON_FILTERS } from './use-explore.constants'
import type { ExploreSort, ListQuery } from './use-explore.types'

/** What a list asks for given the chips, the search and the order; each list takes only the parameters it has. */
export function listQuery(
  list: ExploreList,
  chips: FilterChip[],
  search: string,
  sort: ExploreSort
): ListQuery {
  const { minDurationMs, minRejected, decision, ...filter } = chipsQuery(chips)
  const text = search.trim()
  if (list === 'analyses') return { ...filter, ...(text && { search: text }) }
  if (list === 'requests')
    return {
      ...filter,
      ...(minDurationMs !== undefined && { minDurationMs }),
      ...(minRejected !== undefined && { minRejected }),
      ...(text && { search: text }),
      sort
    }
  return { ...filter, ...(decision && { decision }), ...(text && { search: text }) }
}

/**
 * The filter whose totals are the figures of what a list matches, or nothing when the totals cannot say: the
 * suggestions have none, and a search or a duration or rejection threshold narrows what the totals cannot.
 */
export function totalsFilter(list: ExploreList, query: ListQuery): ObservabilityFilter | undefined {
  if (
    list === 'suggestions' ||
    query.search ||
    query.minDurationMs !== undefined ||
    query.minRejected !== undefined
  )
    return undefined
  return Object.fromEntries(
    COMMON_FILTERS.flatMap((key) => (query[key] === undefined ? [] : [[key, query[key]]]))
  )
}

/** Reads one page of a list, `limit` rows from the row `offset`. */
export async function readPage(
  list: ExploreList,
  query: ListQuery,
  limit: number,
  offset: number
): Promise<ExplorePage> {
  const { observability } = window.hub
  const paged = { ...query, limit, offset }
  if (list === 'analyses') return { list, ...(await observability.analyses(paged)) }
  if (list === 'requests') return { list, ...(await observability.requests(paged)) }
  return { list, ...(await observability.suggestions(paged)) }
}
