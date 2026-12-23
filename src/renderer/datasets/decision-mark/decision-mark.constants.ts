import { makeStyles, tokens } from '@fluentui/react-components'

/** What each decision says: Word is where the author takes it. */
export const DECISION_TEXT = { accept: 'Accepted in Word', reject: 'Rejected in Word' }

/** Said of a suggestion the author never decided on. */
export const UNDECIDED_TEXT = 'Not decided yet'

/** Griffel classes: the word in semibold after a small mark in the color of the decision. */
export const useStyles = makeStyles({
  line: {
    display: 'inline-flex',
    alignItems: 'center',
    columnGap: '6px',
    fontWeight: tokens.fontWeightSemibold
  },
  accepted: { color: tokens.colorPaletteGreenForeground1 },
  rejected: { color: tokens.colorPaletteRedForeground1 }
})
