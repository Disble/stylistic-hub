import { makeStyles, tokens } from '@fluentui/react-components'

/** What the screen is for, under its title. */
export const DESCRIPTION =
  'What your analyses cost and what became of their suggestions. Kept on this computer; nothing is sent anywhere.'

/** The words of the link to Progress, where the author charts are. */
export const TO_PROGRESS = 'How your suggestions land is in Progress'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Shown in place of the chart and the breakdown when the period has no analysis. */
export const EMPTY = {
  title: 'Nothing recorded in this period',
  hint: 'Run an analysis from Word and what it costs shows up here.'
}

/** Griffel classes: the body of the screen under its header, and the empty state. */
export const useStyles = makeStyles({
  // Between the cards and the first chart, at the right; the body's gaps would push them apart.
  toProgress: { alignSelf: 'flex-end', margin: '-16px 0 -16px' },
  body: {
    flex: '0 0 auto',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '32px',
    padding: '24px 32px 32px'
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '4px',
    padding: '64px 0',
    textAlign: 'center'
  },
  emptyTitle: { fontWeight: tokens.fontWeightSemibold },
  hint: { color: tokens.colorNeutralForeground2 }
})
