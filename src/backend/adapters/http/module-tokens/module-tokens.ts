import { sameToken, scopeOf } from './module-tokens.helpers'
import type { ApiScope } from './module-tokens.types'

/**
 * Whether `sent` may call `path`: the hub token reaches every route, a module's token only the
 * scopes that module declared. `tokenOf` derives a module's token (the one function in src/shared/signing, which
 * adapters may not import, so the composition root passes it in).
 */
export function tokenVerifier(
  hubToken: string,
  modules: readonly { id: string; scopes: readonly ApiScope[] }[],
  tokenOf: (id: string) => string
): (sent: string, path: string) => boolean {
  const granted = modules.map(({ id, scopes }) => ({ token: tokenOf(id), scopes }))
  return (sent, path) => {
    if (sameToken(sent, hubToken)) return true
    const scope = scopeOf(path)
    const module = granted.find(({ token }) => sameToken(sent, token))
    return module !== undefined && scope !== undefined && module.scopes.includes(scope)
  }
}
