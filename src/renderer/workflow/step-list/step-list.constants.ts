import { makeStyles } from '@fluentui/react-components'

/** Griffel classes. */
export const useStyles = makeStyles({
  // Cards of a group share their height; the list fills the box around it.
  list: {
    flex: '1 1 auto',
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: '24px'
  },
  connected: { flexWrap: 'nowrap', gap: 0 },
  item: { display: 'flex', alignItems: 'stretch' },
  arrow: { alignSelf: 'center', flex: '0 0 28px' }
})
