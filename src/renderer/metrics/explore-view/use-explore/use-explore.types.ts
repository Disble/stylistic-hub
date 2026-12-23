import type { ObservabilityTotals } from '../../../../shared/bridge'
import type { ChipsQuery } from '../explore-filters'
import type { ExploreList, ExplorePage } from '../explore-lists'

/** How the model calls are ordered, largest first. */
export type ExploreSort = 'started' | 'duration'

/** Everything a list is asked besides its page: the chips' filters, the search and the order. */
export interface ListQuery extends ChipsQuery {
  search?: string
  sort?: ExploreSort
}

/** What the view reads of a list: what arrived last, and where the next read and the next page stand. */
export interface ExploreLoad {
  /** The rows loaded so far, paged in; stays while the next read is under way. Undefined before the first read. */
  page: ExplorePage | undefined
  /** The figures of everything the filters match, when the hub can add them up for these filters. */
  totals: ObservabilityTotals | undefined
  /** The server is not running yet or does not answer, and nothing was loaded. */
  waiting: boolean
  /** Why the last read failed. */
  error: string | undefined
  /** Reads the page after the rows loaded and adds it to them. */
  showMore: () => void
  /** The next page is being read. */
  loadingMore: boolean
  /** Why the next page could not be read. */
  moreError: string | undefined
}

/** A list read from the first row: what it was asked, and the page and the totals that answered. */
export interface Loaded {
  list: ExploreList
  query: ListQuery
  page: ExplorePage
  totals: ObservabilityTotals | undefined
}
