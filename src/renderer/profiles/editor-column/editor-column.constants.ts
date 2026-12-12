import { makeStyles, tokens } from '@fluentui/react-components'

/** The note above a profile the hub has not written yet. */
export const EMPTY_NOTE =
  'This document has no profile yet. The hub writes one after its first analysis in Word. You don’t have to wait: type rules below, or tell Pi how you write. Nothing is saved until you press Save.'

/** The banner shown when an analysis wrote while the user was editing. */
export const ANALYSIS_BANNER =
  'An analysis updated this profile while you were editing. Your changes are still here; the new rule is marked in blue.'

/** Griffel classes of the column. */
export const useStyles = makeStyles({
  column: {
    flexGrow: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px 28px'
  },
  // flexShrink 0: in the column the editor takes the free height, and a banner whose text wraps must keep its
  // full height (its actions move under the text) rather than slide under the editor.
  narrow: { width: '100%', maxWidth: '820px', margin: '0 auto', boxSizing: 'border-box', flexShrink: 0 },
  note: {
    margin: 0,
    padding: '12px 14px',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusLarge,
    color: tokens.colorNeutralForeground2
  }
})
