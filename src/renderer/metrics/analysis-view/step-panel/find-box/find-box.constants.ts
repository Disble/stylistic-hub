import { makeStyles, tokens } from '@fluentui/react-components'

/** What the box says, for its field and buttons. */
export const FIND_LABELS = {
  field: 'Find in this text',
  none: 'No matches',
  previous: 'Previous match',
  next: 'Next match',
  close: 'Close find'
}

/** Griffel classes: the box stays at the top of the page while the text scrolls under it. */
export const useStyles = makeStyles({
  box: {
    position: 'sticky',
    top: 0,
    zIndex: 1,
    display: 'flex',
    alignItems: 'center',
    columnGap: '4px',
    padding: '8px 0',
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  field: { flexGrow: 1 },
  count: {
    minWidth: '72px',
    textAlign: 'center',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2
  }
})
