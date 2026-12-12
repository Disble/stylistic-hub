import { makeStyles } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  provider: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '12px' },
  providerText: { flex: '1 1 160px', display: 'flex', flexDirection: 'column', minWidth: 0 }
})
