import { makeStyles, tokens } from '@fluentui/react-components'
import type { ExploreColumn } from '../../metrics/explore-view/explore-table'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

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
export const COLUMNS: ExploreColumn[] = [
  { key: 'document', label: 'Document', width: '14%', flags: [] },
  { key: 'date', label: 'Date', width: '9.5%', flags: [] },
  { key: 'parts', label: 'Parts', width: '5.2%', flags: ['right'] },
  { key: 'suggestions', label: 'Suggestions', width: '9.1%', flags: ['right'] },
  { key: 'decided', label: 'Decided by the author', width: '25.4%', flags: [] },
  { key: 'steps', label: 'Steps recorded', width: '25%', flags: [] },
  { key: 'action', label: 'Action', width: '11.8%', flags: ['right', 'hidden'] }
]

/** The sentences under "Not usable", in the order they are said. */
export const NOTES = {
  none: 'No step was recorded.',
  beforeRecord: 'Analysed before the hub started recording steps.'
}

/** Griffel classes: the body of the screen under the band. */
export const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', rowGap: '16px', padding: '20px 32px 32px' },
  small: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  notices: { padding: '16px 32px 0' },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '4px',
    padding: '48px 0',
    textAlign: 'center'
  },
  emptyTitle: { fontWeight: tokens.fontWeightSemibold }
})
