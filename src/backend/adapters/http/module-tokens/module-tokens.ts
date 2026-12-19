import { createHmac } from 'node:crypto'
import { AGENT_TOKEN_LABEL } from './module-tokens.constants'
import { sameToken, scopeOf } from './module-tokens.helpers'
import type { ApiScope } from './module-tokens.types'

/**
 * A module's token: HMAC-SHA256 of `module:<id>` keyed by the hub token. The backend derives it from
 * the hub token it already has, so nothing new is stored or passed, and a new hub token renews it.
 */
export function moduleToken(hubToken: string, id: string): string {
  return createHmac('sha256', hubToken).update(`module:${id}`).digest('hex')
}

/**
 * The token of the agents that read the observability record (the MCP endpoint): HMAC-SHA256 of
 * {@link AGENT_TOKEN_LABEL} keyed by the hub token, derived like a module's, so nothing is stored and a
 * new hub token renews it. The hub writes it to the `agent-token` file for the agent's configuration.
 */
export function agentToken(hubToken: string): string {
  return createHmac('sha256', hubToken).update(AGENT_TOKEN_LABEL).digest('hex')
}

/**
 * Whether `sent` may call `path`: the hub token reaches every route, a module's token only the
 * scopes that module declared, and the agent's token only the `observability` scope.
 */
export function tokenVerifier(
  hubToken: string,
  modules: readonly { id: string; scopes: readonly ApiScope[] }[]
): (sent: string, path: string) => boolean {
  const agent = agentToken(hubToken)
  const granted = modules.map(({ id, scopes }) => ({ token: moduleToken(hubToken, id), scopes }))
  return (sent, path) => {
    if (sameToken(sent, hubToken)) return true
    const scope = scopeOf(path)
    if (sameToken(sent, agent)) return scope === 'observability'
    const module = granted.find(({ token }) => sameToken(sent, token))
    return module !== undefined && scope !== undefined && module.scopes.includes(scope)
  }
}
