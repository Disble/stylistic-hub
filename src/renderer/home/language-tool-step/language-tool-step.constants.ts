import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  progress: { color: tokens.colorNeutralForeground2, marginLeft: '6px' },
  bar: { width: '120px' },
  error: { color: tokens.colorPaletteRedForeground1, marginLeft: '6px' }
})
