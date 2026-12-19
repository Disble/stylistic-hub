import { makeStyles, tokens } from '@fluentui/react-components'

/** What the chart is called and says. */
export const CATEGORY_TEXT = {
  title: 'By category',
  caption: 'What gets flagged in your text, and how much of it you reject'
}

/** The table's columns, in order. */
export const CATEGORY_COLUMNS = ['Category', 'Suggestions', 'Accepted', 'Rejected']

/** How much of the bar column the longest bar takes, in percent; the count of suggestions follows it. */
export const LONGEST_BAR = 82

/** Griffel classes: the table, its bars and its figures. */
export const useStyles = makeStyles({
  table: { width: '100%', borderCollapse: 'collapse', fontSize: tokens.fontSizeBase300 },
  head: {
    padding: '0 0 10px',
    fontWeight: tokens.fontWeightRegular,
    textAlign: 'left',
    color: tokens.colorNeutralForeground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  number: { textAlign: 'right', width: '110px' },
  name: { width: '140px' },
  cell: {
    padding: '9px 0',
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    verticalAlign: 'middle'
  },
  category: { color: tokens.colorBrandForegroundLink },
  bars: { display: 'flex', alignItems: 'center', columnGap: '8px' },
  stack: { display: 'flex', columnGap: '2px', flexShrink: 0 },
  segment: { height: '12px', minWidth: '2px' },
  count: { fontSize: tokens.fontSizeBase200, fontVariantNumeric: 'tabular-nums' }
})
