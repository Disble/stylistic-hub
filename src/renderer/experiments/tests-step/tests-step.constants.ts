import { makeStyles, tokens } from '@fluentui/react-components'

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

/** The button that opens the canvas. */
export const OPEN_CANVAS = 'Open canvas'

/** Said beside the way to the canvas after the tests. */
export const CANVAS_NOTE = "Your agent's own cards, if it places any, are on the canvas."

/** Griffel classes: the wait for the agent in the place of the list, and the way to the canvas after it. */
export const useStyles = makeStyles({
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
  foot: { display: 'flex', alignItems: 'center', columnGap: '12px', marginTop: '6px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
