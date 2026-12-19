import type { LineChartDataPoint, VerticalStackedChartProps } from '@fluentui/react-charts'
import { CHART_COLORS } from '../../chart-palette'
import { formatMoment } from '../../format'
import { versus } from '../author-charts.helpers'
import type { HeadlineProps } from '../author-charts.types'
import { DATE_TICKS, MARKER_SIZE, WORDS_TEXT } from './suggestions-per-words.constants'
import type { AuthorAnalysis } from './suggestions-per-words.types'

/** Suggestions per 1,000 words of one analysis; analyses without words are never listed, so this never divides by zero. */
export function perThousand({ suggestions, words }: AuthorAnalysis): number {
  return (suggestions / words) * 1000
}

/** The line under the title: the figure of the period, and the period before's. */
export function wordsCaption({ headline, previous, against }: HeadlineProps): string {
  const current = headline.suggestionsPerThousandWords
  if (current === null) return WORDS_TEXT.none
  const before = previous?.suggestionsPerThousandWords ?? null
  return `${Math.round(current)} in this period${versus(before === null ? null : String(Math.round(before)), against)}`
}

/** The points of the line: one per analysis, when it started and how many suggestions it made per 1,000 words. */
export function linePoints(analyses: AuthorAnalysis[]): LineChartDataPoint[] {
  return analyses.map((analysis) => ({
    x: new Date(analysis.startedAt),
    y: perThousand(analysis),
    markerSize: MARKER_SIZE
  }))
}

/** The dates the time axis names: the first, the last and evenly spaced ones between, without repeats. */
export function dateTicks(analyses: AuthorAnalysis[]): Date[] {
  const first = Date.parse(analyses.at(0)?.startedAt ?? '')
  const last = Date.parse(analyses.at(-1)?.startedAt ?? '')
  const times = Array.from({ length: DATE_TICKS }, (_, i) =>
    Math.round(first + ((last - first) * i) / (DATE_TICKS - 1))
  )
  return [...new Set(times)].map((time) => new Date(time))
}

/** The tooltip of the analysis drawn at `time`: when it started and its figures; nothing where none is drawn. */
export function analysisBar(analyses: AuthorAnalysis[], time: number): VerticalStackedChartProps | undefined {
  const analysis = analyses.find((candidate) => Date.parse(candidate.startedAt) === time)
  if (!analysis) return undefined
  const rate = perThousand(analysis)
  return {
    xAxisPoint: formatMoment(analysis.startedAt),
    chartData: [
      {
        legend: WORDS_TEXT.perThousand,
        data: rate,
        yAxisCalloutData: rate.toFixed(1),
        color: CHART_COLORS.brand
      },
      { legend: WORDS_TEXT.suggestions, data: analysis.suggestions, color: CHART_COLORS.dark },
      { legend: WORDS_TEXT.words, data: analysis.words, color: CHART_COLORS.light }
    ]
  }
}
