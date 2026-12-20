import { makeStyles, tokens } from '@fluentui/react-components'

/** Said while the agent has planned no test. */
export const NO_TESTS =
  'No test yet. Your agent plans the tests; each one waits here for your OK before it spends anything.'

/** What the canvas is, said beside its miniature. */
export const CANVAS_TEXT =
  'The only free-form step. Your agent places cards on a canvas (requirements, plans, results, comparisons, choices) while you talk to it in its own window. The canvas saves itself; you can leave and come back another day.'

/** Said while the experiment just started: it has no tests and its canvas no cards, so it waits for the agent. */
export const WAITING = 'Waiting for your agent'

/** What the agent does with the new experiment, under the waiting heading. */
export const WAITING_TEXT =
  'Tell your agent to work on this experiment. It reads the problem in step 1, then plans tests and places its cards on the canvas. Nothing runs until you start a test here.'

/** The button that copies the message for the agent. */
export const COPY_MESSAGE = 'Copy message for your agent'

/** What the copy button says for a moment after it copied the message. */
export const COPIED_MESSAGE = 'Copied'

/** The button that opens the canvas. */
export const OPEN_CANVAS = 'Open canvas'

/** The words of the button that shows or hides the list of every test. */
export const ALL_TESTS = { show: 'Show all tests', hide: 'Hide all tests' }

/** Griffel classes: the miniature with the words beside it, and the tests below them. */
export const useStyles = makeStyles({
  canvas: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: '32px', rowGap: '16px' },
  side: {
    flex: '1 1 280px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    rowGap: '12px'
  },
  summary: { fontWeight: tokens.fontWeightSemibold },
  text: { margin: 0, color: tokens.colorNeutralForeground2 },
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
  buttons: { display: 'inline-flex', columnGap: '8px' },
  list: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
