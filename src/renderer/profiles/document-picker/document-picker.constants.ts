import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the picker. */
export const useStyles = makeStyles({
  // The picker yields width to the header's actions on a narrow window rather than wrapping them.
  root: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 1, minWidth: 0 },
  field: {
    position: 'relative',
    display: 'flex',
    flexShrink: 1,
    minWidth: '160px',
    ':focus-within': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '1px',
      borderRadius: '4px'
    }
  },
  face: {
    flexGrow: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    boxSizing: 'border-box',
    height: '32px',
    minWidth: '320px',
    padding: '0 10px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderBottomColor: tokens.colorNeutralStrokeAccessible,
    borderRadius: '4px',
    backgroundColor: tokens.colorNeutralBackground1,
    font: `${tokens.fontSizeBase300} ${tokens.fontFamilyBase}`,
    color: tokens.colorNeutralForeground1,
    whiteSpace: 'nowrap'
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: tokens.fontSizeBase200,
    color: '#605e5c'
  },
  chevron: { width: '14px', height: '14px', stroke: '#605e5c', fill: 'none', strokeWidth: '2' },
  native: { position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' },
  title: { width: '240px', minWidth: '160px', flexShrink: 1 }
})
