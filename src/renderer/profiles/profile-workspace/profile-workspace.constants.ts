import { makeStyles } from '@fluentui/react-components'

/** Griffel classes of the workspace. */
export const useStyles = makeStyles({
  root: { display: 'flex', height: '100%', minHeight: 0 },
  main: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' },
  body: { flexGrow: 1, minHeight: 0, display: 'flex' }
})
