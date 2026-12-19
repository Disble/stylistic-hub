import type { ObservabilityFilter, ObservabilityTotals } from '../../../shared/bridge'
import { formatCost, formatCount, formatTokens } from '../format'
import type { ExploreList, ExplorePage } from './explore-lists'
import { NOUNS } from './explore-view.constants'

/**
 * The list a breakdown row's filter belongs in, as the mockup's three examples show: a case is a suggestion's, a
 * step, model or prompt version is a model call's, and a document or a whole period is seen as analyses.
 */
export function initialList(filter: ObservabilityFilter): ExploreList {
  if (filter.case || filter.category || filter.severity) return 'suggestions'
  return filter.step || filter.model || filter.promptVersion ? 'requests' : 'analyses'
}

/** `count` and its noun, in the singular for one. */
function counted(count: number, one: string, many: string): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`
}

/**
 * The line over the table: how many items match, and when the hub can add them up, what they cost and how many
 * tokens and suggestions they hold (for model calls, how many suggestions were rejected).
 */
export function summaryLine(page: ExplorePage, totals: ObservabilityTotals | undefined): string {
  const noun = NOUNS[page.list]
  const head = `${counted(page.total, noun[0], noun[1])} ${page.total === 1 ? 'matches' : 'match'}`
  if (page.list === 'suggestions')
    return `${head} · from ${counted(page.requests, 'model call', 'model calls')} in ${counted(page.analyses, 'analysis', 'analyses')}`
  // The model calls carry their own sums, over everything the filters, thresholds and search match.
  const figures =
    page.list === 'requests'
      ? { cost: page.cost, tokens: page.tokens, suggestions: page.suggestions, rejected: page.rejected }
      : totals && {
          cost: totals.cost,
          tokens: totals.inputTokens + totals.outputTokens + totals.cacheReadTokens + totals.cacheWriteTokens,
          suggestions: totals.suggestions,
          rejected: totals.rejected
        }
  if (!figures) return head
  const suggestions = counted(figures.suggestions, 'suggestion', 'suggestions')
  return [
    head,
    formatCost(figures.cost),
    `${formatTokens(figures.tokens)} tokens`,
    page.list === 'requests' ? `${suggestions}, ${formatCount(figures.rejected)} rejected` : suggestions
  ].join(' · ')
}
