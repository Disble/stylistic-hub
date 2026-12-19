import type { VerticalStackedChartProps } from '@fluentui/react-charts'
import type { ObservabilityAuthor } from '../../../../shared/bridge'
import { formatDay } from '../../format'
import { DECISION } from '../author-charts.constants'
import { percent, versus } from '../author-charts.helpers'
import type { HeadlineProps } from '../author-charts.types'
import { WEEK_TEXT } from './accepted-per-week.constants'

/** The line under the title: the share accepted of what was reviewed, and the period before's. */
export function weekCaption({ headline, previous, against }: HeadlineProps): string {
  if (headline.acceptedShare === null) return WEEK_TEXT.none
  const before = previous?.acceptedShare ?? null
  return `${percent(headline.acceptedShare)} of the suggestions you reviewed were accepted${versus(before === null ? null : percent(before), against)}`
}

/** The share accepted of the suggestions of a week that were reviewed; null when none was. */
function weekShare({ accepted, rejected }: ObservabilityAuthor['weeks'][number]): number | null {
  return accepted + rejected === 0 ? null : accepted / (accepted + rejected)
}

/** The bars of the chart: one per week, stacked accepted, rejected and not reviewed, with the share accepted on top. */
export function weekBars(weeks: ObservabilityAuthor['weeks']): VerticalStackedChartProps[] {
  return weeks.map((week) => ({
    xAxisPoint: `Week of ${formatDay(week.week)}`,
    chartData: [
      { legend: DECISION.accepted.name, data: week.accepted, color: DECISION.accepted.color },
      { legend: DECISION.rejected.name, data: week.rejected, color: DECISION.rejected.color },
      {
        legend: DECISION.notReviewed.name,
        data: week.notReviewed,
        color: DECISION.notReviewed.color,
        // The share goes on the top of the stack, which is the last segment.
        barLabel: percent(weekShare(week))
      }
    ]
  }))
}
