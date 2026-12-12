import type { ServerStatus } from '../../../shared/bridge'
import { SERVER_STATE } from '../../server/server-state'
import { DOT, useStyles } from './server-pill.constants'

/** The server's state and address as a pill, in the screen's header. */
export function ServerPill({ server }: { server: ServerStatus }) {
  const styles = useStyles()
  return (
    <span className={styles.pill}>
      <span aria-hidden className={styles.dot} style={{ backgroundColor: DOT[server.state] }} />
      {`Server ${SERVER_STATE[server.state].label.toLowerCase()} · ${server.address.replace(/^https?:\/\//, '')}`}
    </span>
  )
}
