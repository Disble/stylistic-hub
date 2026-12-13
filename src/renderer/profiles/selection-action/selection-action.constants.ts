import { makeStyles } from '@fluentui/react-components'
/** The height of the action, in px. */
export const ACTION_HEIGHT = 28

/** Griffel classes of the action that offers a selection to Pi. */
export const useStyles = makeStyles({
  action: {
    position: 'absolute',
    zIndex: 2,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    height: `${ACTION_HEIGHT}px`,
    padding: '0 10px',
    border: '0',
    borderRadius: '6px',
    backgroundColor: '#201f1e',
    color: '#ffffff',
    font: '600 12px "Segoe UI", sans-serif',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.24)',
    ':hover': { backgroundColor: '#3b3a39' },
    ':focus-visible': { outline: '2px solid #0f6cbd', outlineOffset: '2px' }
  }
})
