import { makeStyles } from '@fluentui/react-components'

/** Shown when the server is older than the pipeline and cannot describe it. */
export const UPDATE_SERVER = 'Update the local server to see the workflow.'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Griffel classes: the screen fills the flush surface, with the header on top and the board under it. */
export const useStyles = makeStyles({
  screen: { flex: '1 1 auto', minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' },
  notices: { flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px 32px 0' }
})
