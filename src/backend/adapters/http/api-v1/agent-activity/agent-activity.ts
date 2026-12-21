import type { AgentActivity } from './agent-activity.types'

/**
 * Remembers, in memory only, when the latest authenticated request reached the agents' MCP endpoint since the
 * backend started. The endpoint keeps no sessions, so this is all the hub can honestly say about an agent.
 */
export function createAgentActivity(now: () => Date = () => new Date()): AgentActivity {
  let last: string | null = null
  return {
    record: () => {
      last = now().toISOString()
    },
    lastRequestAt: () => last
  }
}
