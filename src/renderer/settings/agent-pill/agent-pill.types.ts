import type { AgentConnection } from '../../../shared/bridge'

/** The header's mark of whether an agent has called. */
export interface AgentPillProps {
  /** What the server last said; undefined before the first answer, when the pill says nothing. */
  connection: AgentConnection | undefined
}
