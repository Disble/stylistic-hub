import { makeStyles } from '@fluentui/react-components'
import { CHART_COLORS } from '../chart-palette'

/** The colours of the series: input is the brand blue, what was read from the cache its tint, output a dark neutral. */
export const SERIES_COLORS = {
  input: CHART_COLORS.brand,
  cacheRead: CHART_COLORS.brandTint,
  output: CHART_COLORS.dark
}

/** What each kind of token is called, in the legend, the tooltip and the bars. */
export const LEGEND_NAMES = { input: 'Input', cacheRead: 'Input read from cache', output: 'Output' }

/** The room the chart leaves around its plot: the value labels on the left, the day labels below. */
export const MARGINS = { top: 8, right: 4, bottom: 23, left: 50 }

/** The height of the plot in pixels, as the mockup draws it. */
const PLOT_HEIGHT = 180

/** The height of the whole chart: the plot and the room around it. */
export const CHART_HEIGHT = PLOT_HEIGHT + MARGINS.top + MARGINS.bottom

/** Griffel classes: the plot, which the chart's card holds under its legend. */
export const useStyles = makeStyles({
  // The chart fits the box it is in, so the box has the chart's height.
  plot: {
    height: `${CHART_HEIGHT}px`,
    // The plot starts 1px higher than the chart's own margin puts it, as the mockup's does; the card keeps its height.
    marginTop: `-${MARGINS.top + 1}px`,
    marginBottom: '1px'
  }
})

/** The legend: the kinds of token the bars stack, in tokens and in cost alike. */
export const LEGEND = [
  { name: LEGEND_NAMES.input, color: SERIES_COLORS.input },
  { name: LEGEND_NAMES.cacheRead, color: SERIES_COLORS.cacheRead },
  { name: LEGEND_NAMES.output, color: SERIES_COLORS.output }
]

/** The steps the axis may count by, as fractions of a power of ten. */
export const AXIS_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]

/** How many intervals the axis has, from 0 to the top. */
export const AXIS_INTERVALS = 4
