import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Griffel classes: the body of a list screen under its band. */
export const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', rowGap: '16px', padding: '20px 32px 32px' },
  small: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  notices: { padding: '16px 32px 0' },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '4px',
    padding: '48px 0',
    textAlign: 'center'
  },
  emptyTitle: { fontWeight: tokens.fontWeightSemibold }
})
