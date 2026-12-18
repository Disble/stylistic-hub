import { sameToken, scopeOf } from './module-tokens.helpers'
import type { ApiScope } from './module-tokens.types'

/**
 * Whether `sent` may call `path` on an access. On a trusted access the hub token reaches every route and a
 * served (Word) module's token the scopes that module declared. On an access that is not trusted, only the
 * token of a module with a `kind` (a plugin) counts, with its declared scopes: neither the hub token nor a
 * Word module's token. `tokenOf` derives a module's token (the one function in src/shared/signing, which
 * adapters may not import, so the composition root passes it in).
 */
export function tokenVerifier(
  hubToken: string,
  modules: readonly { id: string; scopes: readonly ApiScope[]; kind?: string }[],
  tokenOf: (id: string) => string,
  trusted: boolean
): (sent: string, path: string) => boolean {
  const granted = modules
    .filter(({ kind }) => (kind === undefined) === trusted)
    .map(({ id, scopes }) => ({ token: tokenOf(id), scopes }))
  return (sent, path) => {
    if (trusted && sameToken(sent, hubToken)) return true
    const scope = scopeOf(path)
    const module = granted.find(({ token }) => sameToken(sent, token))
    return module !== undefined && scope !== undefined && module.scopes.includes(scope)
  }
}
