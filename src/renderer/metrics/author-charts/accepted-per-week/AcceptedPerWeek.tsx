import { VerticalStackedBarChart } from '@fluentui/react-charts'
import { useMemo } from 'react'
import { AXIS_INTERVALS, ChartTooltip, axisTop } from '../../metrics-chart'
import { DECISION_LEGEND, EMPTY_TEXT } from '../author-charts.constants'
import { ChartFrame } from '../chart-frame'
import { WEEK_AXIS_STEPS, WEEK_HEIGHT, WEEK_MARGINS, WEEK_TEXT } from './accepted-per-week.constants'
import { weekBars, weekCaption } from './accepted-per-week.helpers'
import type { AcceptedPerWeekProps } from './accepted-per-week.types'

/** The suggestions of each week, stacked by what the author decided, with the share accepted of the reviewed. */
export function AcceptedPerWeek({ weeks, headline, previous, against }: AcceptedPerWeekProps) {
  const bars = useMemo(() => weekBars(weeks), [weeks])
  const tallest = Math.max(...weeks.map((week) => week.accepted + week.rejected + week.notReviewed))
  const hasData = weeks.length > 0
  return (
    <ChartFrame
      text={WEEK_TEXT}
      caption={weekCaption({ headline, previous, against })}
      legend={DECISION_LEGEND}
      height={WEEK_HEIGHT}
      hasData={hasData}
      emptyText={EMPTY_TEXT.weeks}
    >
      {hasData && (
        <VerticalStackedBarChart
          data={bars}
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
    </ChartFrame>
  )
}
