import { makeStyles } from '@fluentui/react-components'

/** The section's title. */
export const TITLE = 'Startup'

/** Under the title. */
export const CAPTION = 'What the hub does when you sign in to Windows.'

/** The switch's name. */
export const SWITCH_TITLE = 'Start with Windows'

/** What the switch does. */
export const SWITCH_DESCRIPTION =
  'While Stylistic is connected to Word, the hub starts in the tray when you sign in to Windows, so Word finds it. The window does not open by itself.'

/** Griffel classes: the card holds the row, which brings its own spacing. */
export const useStyles = makeStyles({
  card: { gap: 0, padding: '0 20px' }
})
