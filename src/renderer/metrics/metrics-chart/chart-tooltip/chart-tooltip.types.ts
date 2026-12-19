import type { VerticalStackedChartProps } from '@fluentui/react-charts'
import type { Measure } from '../metrics-chart.types'

/** What a day's tooltip needs: the stack of the day and what its values count. */
export interface ChartTooltipProps {
  /** The day's stack, as the chart draws it. */
  bar: VerticalStackedChartProps
  /** What the values count: tokens or money as the screen writes them, or plain numbers. */
  measure: Measure | 'count'
}
