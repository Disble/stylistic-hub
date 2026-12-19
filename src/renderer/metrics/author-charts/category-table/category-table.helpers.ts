import type { VerticalStackedChartProps } from '@fluentui/react-charts'
import { DECISION } from '../author-charts.constants'
import { percent } from '../author-charts.helpers'
import type { AuthorCategory } from './category-table.types'

/** The share of the reviewed suggestions of a category that went the way of `count`; null when none was reviewed. */
function reviewedShare(count: number, { accepted, rejected }: AuthorCategory): number | null {
  const reviewed = accepted + rejected
  return reviewed === 0 ? null : count / reviewed
}

/** A category's share accepted and rejected of what was reviewed, as the table writes them. */
export function decisionShares(category: AuthorCategory): { accepted: string; rejected: string } {
  return {
    accepted: percent(reviewedShare(category.accepted, category)),
    rejected: percent(reviewedShare(category.rejected, category))
  }
}

/** The widths, in percent of the longest bar, of the three segments of a category's bar. */
export function segmentWidths(category: AuthorCategory, largest: number): number[] {
  return [category.accepted, category.rejected, category.notReviewed].map((count) => (count / largest) * 100)
}

/** The category's counts in the shape a chart tooltip takes. */
export function categoryStack(category: AuthorCategory): VerticalStackedChartProps {
  return {
    xAxisPoint: category.category,
    chartData: [
      { legend: DECISION.accepted.name, data: category.accepted, color: DECISION.accepted.color },
      { legend: DECISION.rejected.name, data: category.rejected, color: DECISION.rejected.color },
      { legend: DECISION.notReviewed.name, data: category.notReviewed, color: DECISION.notReviewed.color }
    ]
  }
}

/** What a screen reader hears for a category's bar. */
export function categoryLabel(category: AuthorCategory): string {
  return `${category.category}: ${category.suggestions} suggestions, ${category.accepted} accepted, ${category.rejected} rejected, ${category.notReviewed} not reviewed yet`
}
