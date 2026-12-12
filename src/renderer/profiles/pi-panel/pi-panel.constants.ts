import { makeStyles, tokens } from '@fluentui/react-components'
import type { PiStatus } from '../use-pi-thread'

/** While Pi is answering or its proposal awaits Keep or Undo, the composer is off. */
export const BLOCKING_STATUSES: PiStatus[] = ['asking', 'proposal']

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
    color: tokens.colorNeutralForeground2
  },
  body: {
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px 18px',
    overflowY: 'auto'
  },
  request: {
    alignSelf: 'flex-end',
    maxWidth: '280px',
    margin: 0,
    padding: '8px 12px',
    backgroundColor: tokens.colorBrandBackground2,
    borderRadius: `${tokens.borderRadiusXLarge} ${tokens.borderRadiusXLarge} ${tokens.borderRadiusSmall} ${tokens.borderRadiusXLarge}`
  }
})
