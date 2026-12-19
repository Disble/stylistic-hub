import { makeStyles, tokens } from '@fluentui/react-components'

/** The two views of the editor, in the order the switch draws them. */
export const VIEWS: { value: 'live' | 'source'; label: string }[] = [
  { value: 'live', label: 'Live' },
  { value: 'source', label: 'Source' }
]

/** Griffel classes of the header. */
export const useStyles = makeStyles({
  header: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px 12px',
    padding: '14px 24px 14px 28px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  title: {
    margin: '0 8px 0 0',
    flexShrink: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  // The title with the picker, and the actions: on a narrow window the actions move under the picker as one
  // row, right-aligned, instead of wrapping one button at a time.
  headerGroup: { display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 },
  actions: { marginLeft: 'auto', flexShrink: 0 },
  // The design's buttons are as wide as their label; Fluent's default is 96px at least.
  button: { minWidth: 0 },
  idle: { '&:disabled': { backgroundColor: '#f3f2f1', border: '1px solid #e1dfdd', color: '#8a8886' } },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
    whiteSpace: 'nowrap',
    fontSize: tokens.fontSizeBase200
  },
  unsaved: { color: '#835c00' },
  savedNote: { color: '#0e700e' },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#e9a100'
  }
})
