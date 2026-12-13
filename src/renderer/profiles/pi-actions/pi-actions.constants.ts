import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the Keep and Undo buttons. */
export const useStyles = makeStyles({
  actions: { display: 'flex', gap: '8px' },
  button: {
    height: '28px',
    minWidth: 0,
    padding: '0 10px',
    fontSize: '12px',
    fontWeight: tokens.fontWeightSemibold
  }
})
