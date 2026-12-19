import { VerticalStackedBarChart } from '@fluentui/react-charts'
import { useMemo } from 'react'
import { ChartTooltip } from './chart-tooltip'
import { formatCost, formatTokens } from '../format'
import { AXIS_INTERVALS, CHART_HEIGHT, LEGEND, MARGINS, useStyles } from './metrics-chart.constants'
import { axisLabels, axisTop, chartBars, daysOf, tallest } from './metrics-chart.helpers'
import type { MetricsChartProps } from './metrics-chart.types'

/** The tokens or the cost of each day of the period as stacked bars, under a legend. */
export function MetricsChart({ series, range, measure }: MetricsChartProps) {
  const styles = useStyles()
  const bars = useMemo(() => chartBars(daysOf(series, range), measure), [series, range, measure])
  const format = measure === 'cost' ? formatCost : formatTokens
  return (
    <div className={styles.card}>
      <div className={styles.legend}>
        {LEGEND.map((entry) => (
          <span key={entry.name} className={styles.legendItem}>
            <span aria-hidden="true" className={styles.swatch} style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
        ))}
      </div>
      <div className={styles.plot}>
        <VerticalStackedBarChart
          data={bars}
          height={CHART_HEIGHT}
          margins={MARGINS}
          hideLegend
          hideLabels
          yMinValue={0}
          yMaxValue={axisTop(tallest(bars))}
          yAxisTickCount={AXIS_INTERVALS}
          tickValues={axisLabels(bars)}
          barWidth="auto"
          maxBarWidth={40}
          xAxisInnerPadding={0.17}
          xAxisOuterPadding={0.05}
          yAxisTickFormat={(value: number) =>
            value === 0 ? (measure === 'cost' ? '$0' : '0') : format(value)
          }
          barGapMax={2}
          isCalloutForStack
          onRenderCalloutPerStack={(bar) => (bar ? <ChartTooltip bar={bar} measure={measure} /> : null)}
        />
      </div>
    </div>
  )
}
