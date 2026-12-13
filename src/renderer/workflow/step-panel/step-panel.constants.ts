import { makeStyles, tokens } from '@fluentui/react-components'

/** Said while no step is picked. */
export const PICK_A_STEP = 'Pick a step to see how it works.'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  panel: { flex: '1 1 340px', maxWidth: '440px', alignSelf: 'flex-start' },
  title: { margin: 0, fontSize: tokens.fontSizeBase500, lineHeight: tokens.lineHeightBase500 },
  text: { margin: 0, color: tokens.colorNeutralForeground2 }
})
