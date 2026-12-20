import { makeStyles, tokens } from '@fluentui/react-components'

/** Said while the agent has planned no test. */
export const NO_TESTS =
  'No test yet. Your agent plans the tests; each one waits here for your OK before it spends anything.'

/** Griffel classes: the summary line over the tests and the tests below it. */
export const useStyles = makeStyles({
  summary: { fontWeight: tokens.fontWeightSemibold },
  list: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
