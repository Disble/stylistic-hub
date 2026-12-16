import { makeStyles, tokens } from '@fluentui/react-components'

/** Said above the panel while an analysis runs. */
export const RUNNING_NOTE = 'An analysis is running. Changes you make here apply to the next one.'

/** Griffel classes: the full-height white column of the approved mockup, which scrolls inside itself. */
export const useStyles = makeStyles({
  panel: {
    boxSizing: 'border-box',
    flex: '1 1 320px',
    minWidth: 0,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `1px solid ${tokens.colorNeutralStroke2}`
  },
  note: {
    padding: '8px 12px',
    borderRadius: '6px',
    backgroundColor: '#ebf3fc',
    border: '1px solid #b4d6fa',
    fontSize: '13px',
    lineHeight: '18px'
  },
  // flexShrink 0: Fluent gives the bar a minimum height of one line, so the column would cut it when its text wraps.
  unavailable: { flexShrink: 0 },
  intro: { display: 'flex', flexDirection: 'column', gap: '4px' },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  text: { margin: 0, color: tokens.colorNeutralForeground2 }
})
