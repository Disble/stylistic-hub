import { makeStyles, tokens } from '@fluentui/react-components'
import type { PiStatus } from '../use-pi-thread'

/** While Pi is answering, the composer is off; an open proposal can be answered, so it does not turn it off. */
export const BLOCKING_STATUSES: PiStatus[] = ['asking']

/** Griffel classes of the panel. */
export const useStyles = makeStyles({
  root: {
    flex: '0 0 360px',
    '@media (max-width: 1179px)': { flexBasis: '300px' },
    display: 'flex',
    flexDirection: 'column',
    borderLeft: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  head: { padding: '16px 18px 12px', borderBottom: `1px solid ${tokens.colorNeutralStroke3}` },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  footnote: {
    margin: '2px 0 0',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: '#605e5c'
  },
  body: {
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px 18px',
    overflowY: 'auto'
  },
  exchange: { display: 'flex', flexDirection: 'column', gap: '12px' }
})
