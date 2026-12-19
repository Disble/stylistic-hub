import { makeStyles, tokens } from '@fluentui/react-components'
import { formatCost, formatCount, formatTokens } from '../../format'

/** Griffel classes: the box of a day's tooltip, its day and its rows. */
export const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '6px',
    padding: '8px 12px',
    minWidth: '140px',
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  day: { fontWeight: tokens.fontWeightSemibold },
  list: { display: 'flex', flexDirection: 'column', rowGap: '4px', margin: 0, padding: 0, listStyle: 'none' },
  row: { display: 'flex', alignItems: 'center', columnGap: '8px' },
  swatch: { width: '10px', height: '10px', borderRadius: tokens.borderRadiusSmall, flexShrink: 0 },
  name: { flexGrow: 1, color: tokens.colorNeutralForeground2 },
  value: { fontVariantNumeric: 'tabular-nums' }
})

/** How each kind of value is written. */
export const FORMATS = { tokens: formatTokens, cost: formatCost, count: formatCount }
