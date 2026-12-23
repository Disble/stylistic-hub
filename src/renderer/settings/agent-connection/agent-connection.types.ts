import type { AgentConnection as Connection } from '../../../shared/bridge'

/** The card with what an agent needs to connect and what the hub knows of it. */
export interface AgentConnectionProps {
  /** What the server last said; undefined before the first answer. */
  connection: Connection | undefined
}
