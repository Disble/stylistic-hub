import { Badge } from '@fluentui/react-components'
import { StatusDot } from '../status-dot'
import { CONNECTED, NONE_YET, useStyles } from './agent-pill.constants'
import type { AgentPillProps } from './agent-pill.types'

/** Green Agent connected once an agent called the MCP endpoint since the backend started, grey No agent yet before. */
export function AgentPill({ connection }: AgentPillProps) {
  const styles = useStyles()
  if (!connection) return null
  const connected = connection.lastRequestAt !== null
  return (
    <Badge
      className={styles.pill}
      appearance={connected ? 'tint' : 'outline'}
      color={connected ? 'success' : 'informative'}
      shape="rounded"
      size="large"
      icon={<StatusDot on={connected} />}
    >
      {connected ? CONNECTED : NONE_YET}
    </Badge>
  )
}
