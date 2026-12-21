import { makeStyles, tokens } from '@fluentui/react-components'

/** The two views of the tests step, in order; the list is the one it opens on. */
export const TABS = [
  ['list', 'List'],
  ['canvas', 'Canvas']
] as const

/** Said while the agent has planned no test. */
export const NO_TESTS =
  'No test yet. Your agent plans the tests; each one waits here for your OK before it spends anything.'

/** What the wait for the agent says while the experiment has no tests and its canvas no cards. */
export const WAITING_FOR_AGENT = {
  title: 'Waiting for your agent',
  text: 'Tell your agent to work on this experiment. It reads the problem in step 1, then plans tests and places its cards on the canvas. Nothing runs until you start a test here.',
  copy: 'Copy message for your agent',
  copied: 'Copied'
} as const

/** Griffel classes: the tabs of the two views, the wait for the agent in the place of the list and their spacing. */
export const useStyles = makeStyles({
  tabs: { marginBottom: '16px' },
  view: { display: 'flex', flexDirection: 'column', rowGap: '16px' },
  agent: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', rowGap: '12px' },
  waiting: { margin: 0, fontWeight: tokens.fontWeightSemibold },
  message: {
    maxWidth: '520px',
    padding: '8px 12px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1
  },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
