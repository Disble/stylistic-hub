/** What the chart is called and says. */
export const WEEK_TEXT = {
  title: 'Accepted per week',
  how: 'Each bar is one week of suggestions. The figure on top is the share you accepted of those you reviewed.',
  yAxis: 'Suggestions',
  none: 'No suggestion reviewed yet in this period'
}

/** The room the chart leaves around its plot: the axis title and labels at the left, the week labels below. */
export const WEEK_MARGINS = { top: 16, right: 4, bottom: 23, left: 50 }

/** The height of the chart in pixels. */
export const WEEK_HEIGHT = 204

/** The steps the axis counts by, so a label is a round number. */
export const WEEK_AXIS_STEPS = [1, 2, 2.5, 5, 7.5, 10]
