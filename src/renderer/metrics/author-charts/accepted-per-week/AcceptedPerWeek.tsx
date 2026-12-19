import { VerticalStackedBarChart } from '@fluentui/react-charts'
import { useMemo } from 'react'
import { ChartCard } from '../../chart-card'
import { ChartHeading } from '../../chart-heading'
import { AXIS_INTERVALS, ChartTooltip, axisTop } from '../../metrics-chart'
import { DECISION_LEGEND, EMPTY_TEXT, useAuthorChartStyles } from '../author-charts.constants'
import { EmptyChart } from '../empty-chart'
import { WEEK_AXIS_STEPS, WEEK_HEIGHT, WEEK_MARGINS, WEEK_TEXT } from './accepted-per-week.constants'
import { weekBars, weekCaption } from './accepted-per-week.helpers'
import type { AcceptedPerWeekProps } from './accepted-per-week.types'

/** The suggestions of each week, stacked by what the author decided, with the share accepted of the reviewed. */
export function AcceptedPerWeek({ weeks, headline, previous, against }: AcceptedPerWeekProps) {
  const styles = useAuthorChartStyles()
  const bars = useMemo(() => weekBars(weeks), [weeks])
  const tallest = Math.max(...weeks.map((week) => week.accepted + week.rejected + week.notReviewed))
  return (
    <section aria-label={WEEK_TEXT.title} className={styles.section}>
      <ChartHeading title={WEEK_TEXT.title} caption={weekCaption({ headline, previous, against })} />
      <ChartCard
        legend={DECISION_LEGEND}
        how={weeks.length ? WEEK_TEXT.how : undefined}
        height={weeks.length ? WEEK_HEIGHT : undefined}
      >
        {weeks.length === 0 ? (
          <EmptyChart text={EMPTY_TEXT.weeks} />
        ) : (
          <VerticalStackedBarChart
            data={bars}
            height={WEEK_HEIGHT}
            margins={WEEK_MARGINS}
            hideLegend
            yMinValue={0}
            yMaxValue={axisTop(tallest, WEEK_AXIS_STEPS)}
            yAxisTickCount={AXIS_INTERVALS}
            yAxisTitle={WEEK_TEXT.yAxis}
            barWidth="auto"
            maxBarWidth={44}
            xAxisInnerPadding={0.4}
            xAxisOuterPadding={0.1}
            barGapMax={2}
            isCalloutForStack
            onRenderCalloutPerStack={(bar) => (bar ? <ChartTooltip bar={bar} measure="count" /> : null)}
          />
        )}
      </ChartCard>
    </section>
  )
}
