import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  list: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px 20px',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200
  },
  item: { display: 'flex', gap: '6px', alignItems: 'center' },
  done: { color: tokens.colorPaletteGreenForeground1 },
  working: { color: tokens.colorNeutralForeground3 },
  failed: { color: tokens.colorPaletteRedForeground1 },
  todo: { color: tokens.colorPaletteDarkOrangeForeground1 }
})
