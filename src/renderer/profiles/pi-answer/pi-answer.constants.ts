import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of Pi's answer. */
export const useStyles = makeStyles({
  error: { overflowWrap: 'anywhere' },
  kept: {
    alignSelf: 'flex-start',
    padding: '2px 8px',
    border: '1px solid #9fd89f',
    borderRadius: '4px',
    backgroundColor: '#f1faf1',
    color: '#0e700e',
    fontSize: '12px'
  },
  undone: {
    alignSelf: 'flex-start',
    padding: '2px 8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: '4px',
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground2,
    fontSize: '12px'
  }
})
