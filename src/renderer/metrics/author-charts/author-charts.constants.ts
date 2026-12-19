import { makeStyles } from '@fluentui/react-components'
import { CHART_COLORS } from '../chart-palette'

/** What the author did with a suggestion, as the legends of the week chart and the category table name it. */
export const DECISION = {
  accepted: { name: 'Accepted', color: CHART_COLORS.brand },
  rejected: { name: 'Rejected', color: CHART_COLORS.dark },
  notReviewed: { name: 'Not reviewed yet', color: CHART_COLORS.light }
}

/** The legend of the charts that count decisions, in the order the bars stack them. */
export const DECISION_LEGEND = [DECISION.accepted, DECISION.rejected, DECISION.notReviewed]

/** What a chart says where its period has nothing to draw. */
export const EMPTY_TEXT = {
  weeks: 'No suggestion was made in this period.',
  analyses: 'No analysis with a text was recorded in this period.',
  categories: 'No suggestion was made in this period.'
}

/** What a figure is where there is nothing to divide by. */
export const NO_SHARE = '–'

/** Griffel classes: the two charts side by side, the table below them. */
export const useAuthorChartStyles = makeStyles({
  author: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  pair: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    columnGap: '16px',
    '@media (max-width: 1100px)': { gridTemplateColumns: 'minmax(0, 1fr)', rowGap: '12px' }
  },
  section: { display: 'flex', flexDirection: 'column', rowGap: '12px', minWidth: 0 }
})
