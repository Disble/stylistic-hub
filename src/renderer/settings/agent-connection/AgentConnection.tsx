import { mergeClasses } from '@fluentui/react-components'
import { CopyButton } from '../../ui/copy-button'
import { Section, Surface } from '../../ui/layout'
import { StatusDot } from '../status-dot'
import { clockTime } from './agent-connection.helpers'
import { CAPTION, CAPTION_NO_AGENT, LABELS, STATUS, TITLE, useStyles } from './agent-connection.constants'
import type { AgentConnectionProps } from './agent-connection.types'

/**
 * What an agent needs to connect over MCP (the address and the file with its token) and what the hub knows of
 * it: whether it called since the backend started, and when it last did.
 */
export function AgentConnection({ connection }: AgentConnectionProps) {
  const styles = useStyles()
  const last = connection?.lastRequestAt ?? null
  return (
    <Section title={TITLE} caption={last === null ? CAPTION_NO_AGENT : CAPTION}>
      <Surface className={styles.card}>
        <div className={styles.row}>
          <span className={styles.status}>
            <StatusDot on={last !== null} />
            {last === null ? STATUS.none : STATUS.connected}
          </span>
          {last !== null && <span className={styles.muted}>Last request {clockTime(last)}</span>}
        </div>
        {connection && (
          <>
            <div className={styles.row}>
              <span className={styles.muted}>{LABELS.tokenFile}</span>
              <span className={mergeClasses(styles.mono, styles.path)}>{connection.tokenFile}</span>
            </div>
            <div className={mergeClasses(styles.row, styles.addressRow)}>
              <span className={styles.label}>{LABELS.address}</span>
              <code className={styles.address}>{connection.address}</code>
              <CopyButton text={connection.address} />
            </div>
          </>
        )}
      </Surface>
    </Section>
  )
}
