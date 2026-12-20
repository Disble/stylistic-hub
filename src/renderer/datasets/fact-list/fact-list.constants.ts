import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: names in a column of their own, values beside them. */
export const useStyles = makeStyles({
  list: {
    margin: 0,
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    columnGap: '16px',
    fontVariantNumeric: 'tabular-nums'
  },
  name: { color: tokens.colorNeutralForeground2 },
  strong: { fontWeight: tokens.fontWeightSemibold },
  value: { margin: 0, minWidth: 0, overflowWrap: 'anywhere' }
})
