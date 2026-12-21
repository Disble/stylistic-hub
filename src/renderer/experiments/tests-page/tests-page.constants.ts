import { columnsOf } from '../../metrics/explore-view/explore-table'
import { makeStyles, tokens } from '@fluentui/react-components'
import type { VerdictTone } from '../test-verdict'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** What the screen says it is for. */
export const DESCRIPTION =
  'Every test your agent ran for this experiment. Opening one shows the saved comparison and costs nothing.'

/** Said under the table. */
export const FOOT =
  'Open shows the saved result and costs nothing. A test is repeated by your agent, which plans it here for you to start.'

/** The columns of the table of tests. */
export const COLUMNS = columnsOf([
  ['date', 'Date', '13%'],
  ['source', 'Source analysis', '19%'],
  ['scope', 'Scope', '11%'],
  ['change', 'What changed', '19%'],
  ['verdict', 'Verdict', '24%'],
  ['cost', 'Cost', '6%', 'right'],
  ['open', 'Open', '8%', 'hidden']
])

/** Griffel classes: the body under the band. */
export const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', rowGap: '12px', padding: '24px 32px 36px' },
  small: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  notices: { padding: '16px 32px 0' }
})

/** The color and the shape of the mark a verdict gets in the table. */
export const MARKS: Record<
  VerdictTone,
  { tone: 'success' | 'danger' | 'warning' | 'neutral'; round: boolean }
> = {
  good: { tone: 'neutral', round: true },
  doubtful: { tone: 'warning', round: false },
  bad: { tone: 'danger', round: false },
  plain: { tone: 'neutral', round: true }
}
