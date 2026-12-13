import { makeStyles } from '@fluentui/react-components'

/** Griffel classes. */
export const useStyles = makeStyles({
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', alignItems: 'stretch', gap: '12px' },
  connected: { gap: 0 },
  item: { display: 'flex', alignItems: 'stretch' },
  arrow: { alignSelf: 'center', flex: '0 0 28px' }
})
