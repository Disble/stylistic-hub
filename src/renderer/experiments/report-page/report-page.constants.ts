import { columnsOf } from '../../metrics/explore-view/explore-table'
import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Said in the outcome when no Conclusion card was placed. */
export const NO_CONCLUSION = 'Nothing was recorded as kept.'

/** Said under the outcome when no Conclusion card was placed: only where the numbers come from. */
export const NO_OUTCOME_NOTE = 'The numbers below come from the saved tests.'

/** Said under the outcome's sentence: who wrote it and where the numbers come from. */
export const OUTCOME_NOTE = `Sentence written by your agent. ${NO_OUTCOME_NOTE}`

/** Said under the requirements. */
export const REQUIREMENTS_NOTE = 'A requirement can end as Met, Not met or Not measured.'

/** Said under the tests. */
export const TESTS_NOTE = 'Each test opens its own result screen. Totals leave out the watched suggestion.'

/** What the report says no test tells, in one line under the tests. */
export const CANNOT_TELL_NOTE =
  'small worsening; whether new suggestions are good; the effect on other parts or documents; whether the change is what removed the failure, since each test was one run and the model varies.'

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
    fontSize: '22px',
    lineHeight: '30px',
    fontWeight: tokens.fontWeightSemibold
  },
  text: { margin: 0 },
  small: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  cannot: {
    margin: 0,
    padding: '10px 16px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  actions: { display: 'flex', columnGap: '12px' }
})
