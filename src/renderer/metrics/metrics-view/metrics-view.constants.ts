import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Shown in place of the chart and the breakdown when the period has no analysis. */
export const EMPTY = {
  title: 'Nothing recorded in this period',
  hint: 'Run an analysis from Word and what it costs shows up here.'
}

/** Griffel classes: the screen of the mockup, a header band over a scrolling body. */
export const useStyles = makeStyles({
  screen: {
    flex: '1 1 auto',
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    backgroundColor: tokens.colorNeutralBackground1
  },
  notices: { padding: '16px 32px 0' },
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
