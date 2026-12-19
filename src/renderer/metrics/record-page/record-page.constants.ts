import { makeStyles, tokens } from '@fluentui/react-components'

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
  notices: { padding: '16px 32px 0' }
})
