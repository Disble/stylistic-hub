import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  head: { display: 'flex', alignItems: 'center', gap: '10px' },
  muted: { margin: 0, color: tokens.colorNeutralForeground2 },
  rowName: { flex: 1, minWidth: 0 },
  actions: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 'auto' }
})
