import type { ObservabilityFilter, ObservabilityTotals } from '../../../shared/bridge'
import { formatCost, formatCount, formatTokens } from '../format'
import type { ExploreList, ExplorePage } from './explore-lists'
import { NOUNS } from './explore-view.constants'

/**
 * The list a breakdown row's filter belongs in, as the mockup's three examples show: a case is a suggestion's, a
 * step, model or prompt version is a model call's, and a document or a whole period is seen as analyses.
 */
export function initialList(filter: ObservabilityFilter): ExploreList {
  if (filter.case) return 'suggestions'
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
  if (!totals) return head
  const tokens = totals.inputTokens + totals.outputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
  const suggestions = counted(totals.suggestions, 'suggestion', 'suggestions')
  const figures = [
    formatCost(totals.cost),
    `${formatTokens(tokens)} tokens`,
    page.list === 'requests' ? `${suggestions}, ${formatCount(totals.rejected)} rejected` : suggestions
  ]
  return [head, ...figures].join(' · ')
}
