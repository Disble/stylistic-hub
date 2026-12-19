import { makeStyles, tokens } from '@fluentui/react-components'

/** The colours of the series, as the mockup draws them; the chart takes colours as data, so no token applies. */
export const SERIES_COLORS = { input: '#257de0', cacheRead: '#f47230', output: '#00b894' }

/** The room the chart leaves around its plot: the value labels on the left, the day labels below. */
export const MARGINS = { top: 8, right: 4, bottom: 23, left: 50 }

/** The height of the plot in pixels, as the mockup draws it. */
const PLOT_HEIGHT = 180

/** The height of the whole chart: the plot and the room around it. */
export const CHART_HEIGHT = PLOT_HEIGHT + MARGINS.top + MARGINS.bottom

/** Griffel classes: the chart's card, its legend and its plot. */
export const useStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '14px',
    padding: '20px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    columnGap: '16px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  legendItem: { display: 'flex', alignItems: 'center', columnGap: '6px' },
  // The chart's tooltip sits beside the bar and would cover the next bars: a pointer passes through it.
  // The chart fits the box it is in, so the box has the chart's height. Its tooltip is only to be read: a pointer passes through.
  plot: {
    height: `${CHART_HEIGHT}px`,
    // The plot starts 1px higher than the chart's own margin puts it, as the mockup's does; the card keeps its height.
    marginTop: `-${MARGINS.top + 1}px`,
    marginBottom: '1px',
    // The chart sizes the tooltip to the room it finds above the bar: cut to it, a tall one would scroll inside
    // itself or spill out of its box, so the tooltip keeps the height of its content.
    // The chart's root hides what overflows it, and the tooltip opens inside it: let a tooltip near the axis show whole.
    '& .fui-cart__root': { overflow: 'visible' },
    '& .fui-PopoverSurface': {
      pointerEvents: 'none',
      height: 'auto !important',
      maxHeight: 'none !important',
      overflow: 'visible !important'
    },
    // The axis labels are plain text, not the chart's semibold, as the mockup writes them.
    '& .tick text': {
      fontSize: '11px',
      fontWeight: tokens.fontWeightRegular,
      fill: tokens.colorNeutralForeground2
    },
    '& .fui-cart__xAxis .tick text': { transform: 'translateY(-5px)' }
  },
  swatch: { width: '10px', height: '10px', borderRadius: tokens.borderRadiusSmall }
})

/** The legend: the kinds of token the bars stack, in tokens and in cost alike. */
export const LEGEND = [
  { name: 'Input', color: SERIES_COLORS.input },
  { name: 'Cache read', color: SERIES_COLORS.cacheRead },
  { name: 'Output', color: SERIES_COLORS.output }
]

/** The steps the axis may count by, as fractions of a power of ten. */
export const AXIS_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]

/** How many intervals the axis has, from 0 to the top. */
export const AXIS_INTERVALS = 4
