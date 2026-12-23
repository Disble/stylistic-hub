import { columnsOf } from '../../metrics/explore-view/explore-table'

/** The title of the screen. */
export const TITLE = 'Datasets'

/** What the screen is for, under its title. */
export const DESCRIPTION =
  'Every analysis the hub recorded, with what each step received and returned and what you decided in Word. Open one to find the suggestion that failed.'

/** Under the table: why some analyses cannot be opened, and where tests are asked for. */
export const FOOT =
  'A test needs the input and output of every step, so only analyses with every step recorded can be opened. Tests are asked for in your agent, not here.'

/** Shown in place of the table when the record holds no analysis. */
export const EMPTY = {
  title: 'No analysis recorded yet',
  hint: 'Analyse a document from Word and it shows up here.'
}

/** The columns of the table of the mockup. */
export const COLUMNS = columnsOf([
  ['document', 'Document', '14%'],
  ['date', 'Date', '9.5%'],
  ['parts', 'Parts', '5.2%', 'right'],
  ['suggestions', 'Suggestions', '9.1%', 'right'],
  ['decided', 'Decided by the author', '25.4%'],
  ['steps', 'Steps recorded', '25%'],
  ['action', 'Action', '11.8%', 'right', 'hidden']
])

/** The sentences under "Not usable", in the order they are said. */
export const NOTES = {
  none: 'No step was recorded.',
  beforeRecord: 'Analysed before the hub started recording steps.'
}
