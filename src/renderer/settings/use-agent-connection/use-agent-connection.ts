import { useEffect, useState } from 'react'
import type { AgentConnection } from '../../../shared/bridge'
import { POLL_MS } from './use-agent-connection.constants'

/**
 * The agent connection, asked of the server every few seconds while `enabled` and the screen is mounted; nothing is
 * asked while it is not. A server that cannot be asked leaves what was read before.
 */
export function useAgentConnection(enabled: boolean): AgentConnection | undefined {
  const [connection, setConnection] = useState<AgentConnection | undefined>()
  useEffect(() => {
    if (!enabled) return
    let mounted = true
    const poll = () =>
      window.hub.developer.agent().then(
        (current) => mounted && setConnection(current),
        () => undefined
      )
    void poll()
    const timer = setInterval(() => void poll(), POLL_MS)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [enabled])
  return enabled ? connection : undefined
}
