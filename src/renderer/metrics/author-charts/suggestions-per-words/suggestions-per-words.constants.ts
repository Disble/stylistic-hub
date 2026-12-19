import { CHART_COLORS } from '../../chart-palette'
import type { LegendEntry } from '../../chart-card'

/** What the chart is called and says. */
export const WORDS_TEXT = {
  title: 'Suggestions per 1,000 words',
  how: 'How many changes an analysis proposed for every 1,000 words of your text. Lower means it found less to change.',
  yAxis: 'Per 1,000 words',
  none: 'No analysis with a text yet in this period',
  perThousand: 'Per 1,000 words',
  suggestions: 'Suggestions',
  words: 'Words'
}

/** The one line of the chart: an analysis is a point on it. */
export const WORDS_LEGEND: LegendEntry[] = [
  { name: 'One analysis', color: CHART_COLORS.brand, shape: 'line' }
]

/** The room the chart leaves around its plot: the axis title and labels at the left, the dates below. */
export const WORDS_MARGINS = { top: 10, right: 8, bottom: 23, left: 50 }

/** The height of the chart in pixels. */
export const WORDS_HEIGHT = 204

/** How many intervals the value axis has. */
export const WORDS_INTERVALS = 3

/** The steps the value axis counts by, so a label is a round number. */
export const WORDS_AXIS_STEPS = [1, 2, 5, 10]

/** How many dates the time axis names. */
export const DATE_TICKS = 5

/** The size of the dot of each analysis. */
export const MARKER_SIZE = 4
