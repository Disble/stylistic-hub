import { makeStyles, tokens } from '@fluentui/react-components'

/** Said while the agent has planned no test. */
export const NO_TESTS =
  'No test yet. Your agent plans the tests; each one waits here for your OK before it spends anything.'

/** What the canvas is, said beside its miniature. */
export const CANVAS_TEXT =
  'The only free-form step. Your agent places cards on a canvas (requirements, plans, results, comparisons, choices) while you talk to it in its own window. The canvas saves itself; you can leave and come back another day.'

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
  list: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
