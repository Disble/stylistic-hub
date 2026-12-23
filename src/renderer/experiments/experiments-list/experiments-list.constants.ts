import { columnsOf } from '../../metrics/explore-view/explore-table'

/** What the screen says: its title, what it is for, the line under the table and what it shows with no experiment. */
export const TEXT = {
  title: 'Experiments',
  description:
    'Each experiment goes from a failing suggestion to its results in three steps. Open one to continue where you left it.',
  foot: 'A row opens its experiment page, with the three steps and where it stands. Every test belongs to the experiment it was run for.',
  empty: {
    title: 'No experiment yet',
    hint: 'Your agent opens experiments: ask it to start one from a suggestion you found in Datasets.'
  }
}

/** The columns of the table of the mockup. */
export const COLUMNS = columnsOf([
  ['name', 'Name', '30%'],
  ['state', 'State', '15%'],
  ['step', 'Step', '26%'],
  ['tests', 'Tests run', '9%', 'right'],
  ['cost', 'Cost', '9%', 'right'],
  ['action', 'Action', '11%', 'right', 'hidden']
])
