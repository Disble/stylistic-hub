import { createHmac } from 'node:crypto'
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
 * Whether `sent` may call `path`: the hub token reaches every route, a module's token only the
 * scopes that module declared.
 */
export function tokenVerifier(
  hubToken: string,
  modules: readonly { id: string; scopes: readonly ApiScope[] }[]
): (sent: string, path: string) => boolean {
  const granted = modules.map(({ id, scopes }) => ({ token: moduleToken(hubToken, id), scopes }))
  return (sent, path) => {
    if (sameToken(sent, hubToken)) return true
    const scope = scopeOf(path)
    const module = granted.find(({ token }) => sameToken(sent, token))
    return module !== undefined && scope !== undefined && module.scopes.includes(scope)
  }
}
