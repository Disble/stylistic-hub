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
  // full height rather than slide under the editor.
  narrow: { width: '100%', maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box', flexShrink: 0 },
  banner: {
    width: '100%',
    maxWidth: '720px',
    margin: '0 auto',
    boxSizing: 'border-box',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    backgroundColor: '#e8f1fa',
    border: '1px solid #b4d6fa',
    borderRadius: tokens.borderRadiusLarge
  },
  bannerIcon: {
    flex: '0 0 20px',
    width: '20px',
    height: '20px',
    stroke: '#0f548c',
    fill: 'none',
    strokeWidth: '1.6'
  },
  bannerText: { flex: 1 },
  keep: { minWidth: 0, whiteSpace: 'nowrap' }
})
