import { createHmac } from 'node:crypto'
import { AGENT_TOKEN_LABEL } from './module-tokens.constants'
import { sameToken, scopeOf } from './module-tokens.helpers'
import type { ApiScope } from './module-tokens.types'

/**
/**
 * The token of the agents that read the observability record (the MCP endpoint): HMAC-SHA256 of
 * {@link AGENT_TOKEN_LABEL} keyed by the hub token, derived like a module's, so nothing is stored and a
 * new hub token renews it. The hub writes it to the `agent-token` file for the agent's configuration.
 */
export function agentToken(hubToken: string): string {
  return createHmac('sha256', hubToken).update(AGENT_TOKEN_LABEL).digest('hex')
}

/**
 * Whether `sent` may call `path` on an access. On a trusted access the hub token reaches every route, a
 * served (Word) module's token the scopes that module declared, and the agent's token only the
 * `observability` scope. On an access that is not trusted, only the token of a module with a `kind` (a
 * plugin) counts, with its declared scopes: neither the hub token, nor a Word module's, nor the agent's.
 * `tokenOf` derives a module's token (the one function in src/shared/signing, which adapters may not
 * import, so the composition root passes it in).
 */
export function tokenVerifier(
  hubToken: string,
  modules: readonly { id: string; scopes: readonly ApiScope[]; kind?: string }[],
  tokenOf: (id: string) => string,
  trusted: boolean
): (sent: string, path: string) => boolean {
  const agent = agentToken(hubToken)
  const granted = modules
    .filter(({ kind }) => (kind === undefined) === trusted)
    .map(({ id, scopes }) => ({ token: tokenOf(id), scopes }))
  return (sent, path) => {
    if (trusted && sameToken(sent, hubToken)) return true
    const scope = scopeOf(path)
    if (trusted && sameToken(sent, agent)) return scope === 'observability'
    const module = granted.find(({ token }) => sameToken(sent, token))
    return module !== undefined && scope !== undefined && module.scopes.includes(scope)
  }
}
