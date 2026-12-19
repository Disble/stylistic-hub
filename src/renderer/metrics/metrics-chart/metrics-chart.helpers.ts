import type { VerticalStackedChartProps } from '@fluentui/react-charts'
import type { ObservabilitySeriesRow } from '../../../shared/bridge'
import { formatDay } from '../format'
import { DAY_MS, type PeriodRange } from '../period'
import { AXIS_INTERVALS, AXIS_STEPS, LEGEND_NAMES, SERIES_COLORS } from './metrics-chart.constants'
import type { Measure } from './metrics-chart.types'

/** The UTC day (`2026-12-02`) of an instant. */
function dayOf(instant: number): string {
  return new Date(instant).toISOString().slice(0, 10)
}

/**
 * Every day of the period, an empty one where the record has no request. Without bounds, from the first day of
 * the record to its last.
 */
export function daysOf(
  series: ObservabilitySeriesRow[],
  { from, to }: PeriodRange
): ObservabilitySeriesRow[] {
  const known = new Map(series.map((row) => [row.day, row]))
  const first = from ? Date.parse(from) : Date.parse(series.at(0)?.day ?? '')
  const last = to ? Date.parse(to) - 1 : Date.parse(series.at(-1)?.day ?? '')
  if (Number.isNaN(first) || Number.isNaN(last)) return []
  const days: ObservabilitySeriesRow[] = []
  for (let at = first; at <= last; at += DAY_MS) {
    const day = dayOf(at)
    days.push(
      known.get(day) ?? {
        day,
        inputTokens: 0,
        cacheReadTokens: 0,
        outputTokens: 0,
        cost: 0,
        inputCost: 0,
        cacheReadCost: 0,
        outputCost: 0
      }
    )
  }
  return days
}

/** The bars of the chart: one per day, stacked by kind of token, or by what each kind cost. */
export function chartBars(days: ObservabilitySeriesRow[], measure: Measure): VerticalStackedChartProps[] {
  return days.map((row) => {
    const [input, cacheRead, output] =
      measure === 'tokens'
        ? [row.inputTokens, row.cacheReadTokens, row.outputTokens]
        : [row.inputCost, row.cacheReadCost, row.outputCost]
    return {
      xAxisPoint: formatDay(row.day),
      chartData: [
        { legend: LEGEND_NAMES.input, data: input, color: SERIES_COLORS.input },
        { legend: LEGEND_NAMES.cacheRead, data: cacheRead, color: SERIES_COLORS.cacheRead },
        { legend: LEGEND_NAMES.output, data: output, color: SERIES_COLORS.output }
      ]
    }
  })
}

/** The top of the axis for bars as tall as `largest`: `intervals` equal steps, taken from `steps`, that reach it. */
export function axisTop(
  largest: number,
  steps: number[] = AXIS_STEPS,
  intervals: number = AXIS_INTERVALS
): number {
  if (largest <= 0) return intervals
  const raw = largest / intervals
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = (steps.find((candidate) => candidate * power >= raw - 1e-9) ?? 10) * power
  return step * intervals
}

/** The height of the tallest bar of the chart. */
export function tallest(bars: VerticalStackedChartProps[]): number {
  return Math.max(0, ...bars.map((bar) => bar.chartData.reduce((sum, point) => sum + Number(point.data), 0)))
}

/** The labels the x axis shows: the first day, the last, and three evenly spaced between them. */
export function axisLabels(bars: VerticalStackedChartProps[]): string[] {
  const last = bars.length - 1
  const labels = [0, 1, 2, 3, 4].map((i) => bars[Math.floor((i * last) / 4)]?.xAxisPoint)
  return [...new Set(labels.filter((label): label is string => typeof label === 'string'))]
}
