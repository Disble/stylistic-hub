import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' },
  check: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' },
  upToDate: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    color: tokens.colorPaletteGreenForeground1,
    fontWeight: tokens.fontWeightSemibold
  }
})
