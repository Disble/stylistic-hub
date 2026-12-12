import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the notes about the pictures. */
export const useStyles = makeStyles({
  note: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground3 },
  problem: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorPaletteRedForeground1 }
})
