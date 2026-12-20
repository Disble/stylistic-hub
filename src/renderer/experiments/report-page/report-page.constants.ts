import { columnsOf } from '../experiment-figures'
import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Said in the outcome when no Conclusion card was placed. */
export const NO_CONCLUSION =
  'Nothing was recorded as kept. Your agent places a Conclusion card on the canvas when it knows.'

/** Said under the outcome's sentence: who wrote it and where the numbers come from. */
export const OUTCOME_NOTE = 'Sentence written by your agent. The numbers below come from the saved tests.'

/** Said under the requirements. */
export const REQUIREMENTS_NOTE = 'A requirement can end as Met, Not met or Not measured.'

/** Said under the tests. */
export const TESTS_NOTE = 'Each test opens its own result screen. Totals leave out the watched suggestion.'

/** The columns of the requirements. */
export const REQUIREMENT_COLUMNS = columnsOf([
  ['requirement', 'Requirement', '75%'],
  ['result', 'Result', '25%']
])

/** The columns of the tests table. */
export const TEST_COLUMNS = columnsOf([
  ['attempt', 'Attempt', '20%'],
  ['change', 'What changed', '24%'],
  ['watched', 'Watched point', '16%'],
  ['lost', 'Accepted lost', '18%'],
  ['total', 'Total suggestions', '12%', 'right'],
  ['cost', 'Cost', '10%', 'right']
])

/** Griffel classes: the cards of the report. */
export const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', rowGap: '20px', padding: '24px 32px 36px' },
  notices: { padding: '16px 32px 0' },
  headline: {
    margin: 0,
    fontSize: tokens.fontSizeHero700,
    lineHeight: tokens.lineHeightHero700,
    fontWeight: tokens.fontWeightSemibold
  },
  text: { margin: 0 },
  small: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  actions: { display: 'flex', columnGap: '12px' }
})
