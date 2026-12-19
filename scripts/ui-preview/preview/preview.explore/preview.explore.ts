import {
  EXPLORE_PREVIEW_REQUEST_SUMS,
  EXPLORE_PREVIEW_SOURCES,
  EXPLORE_PREVIEW_TOTALS
} from './preview.explore.constants'
import { analysisItems, page, requestItems, suggestionItems } from './preview.explore.helpers'

/** The three lists of the Explore screen over an invented record; they ignore the filters, as the sample is fixed. */
export function explorePreview() {
  const analyses = analysisItems(EXPLORE_PREVIEW_TOTALS.analyses)
  const requests = requestItems(EXPLORE_PREVIEW_TOTALS.requests)
  const suggestions = suggestionItems(EXPLORE_PREVIEW_TOTALS.suggestions)
  return {
    analyses: async (query: { offset?: number | undefined; limit?: number | undefined }) =>
      page(analyses, query),
    requests: async (query: { offset?: number | undefined; limit?: number | undefined }) => ({
      ...page(requests, query),
      ...EXPLORE_PREVIEW_REQUEST_SUMS
    }),
    suggestions: async (query: { offset?: number | undefined; limit?: number | undefined }) => ({
      ...page(suggestions, query),
      ...EXPLORE_PREVIEW_SOURCES
    })
  }
}
