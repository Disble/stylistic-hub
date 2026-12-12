import { Badge, Button } from '@fluentui/react-components'
import { Server24Regular } from '@fluentui/react-icons'
import type { ServerStatus } from '../../../shared/bridge'
import type { Screen } from '../../hub-state'
import { SERVER_STATE } from '../../server/server-state'
import { ComponentCard } from '../component-card'
import { useStyles } from './server-card.constants'

/** The local server: its state, version and address, and the Server screen. */
export function ServerCard({
  server,
  onOpen
}: {
  server: ServerStatus | undefined
  onOpen: (screen: Screen) => void
}) {
  const styles = useStyles()
  return (
    <ComponentCard
      title="Local server"
      caption="Analysis engine, AI provider and document memory"
      icon={Server24Regular}
      iconClass={styles.serverIcon}
      badge={
        server && (
          <Badge appearance="tint" color={SERVER_STATE[server.state].color}>
            {SERVER_STATE[server.state].label}
          </Badge>
        )
      }
      details={[
        { term: 'Version', value: server?.version ?? '—', mono: true },
        { term: 'Address', value: server ? `${server.address}/api` : '—', mono: true }
      ]}
      action={<Button onClick={() => onOpen('server')}>Manage server</Button>}
    />
  )
}
