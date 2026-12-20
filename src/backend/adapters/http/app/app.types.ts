import type { apiV1 } from '../api-v1'
import type { ApiScope } from '../module-tokens'

/**
 * How one access to the hub behaves, fixed when its shell is built (the constants are in
 * src/shared/hub-origin, which adapters cannot import, so the composition root passes them in).
 */
export interface AccessPolicy {
  /** The scheme callers use; names the origin CORS grants on a trusted access. */
  scheme: 'http' | 'https'
  /** The port the access listens on; its Host names are `localhost` and `127.0.0.1` on it. */
  port: number
  /**
   * Whether the add-in pages, the Word modules and the hub token belong to this access. An access that is not
   * trusted serves none of them, has no CORS and accepts only the tokens of plugin modules.
   */
  trusted: boolean
}

/** What one shell of the hub needs from the composition root. */
export interface HttpAppOptions {
  access: AccessPolicy
  /** Per-install secret: the bearer token of the add-in at the root, valid on every API route of a trusted access. */
  token: string
  /** stylistic-addon's build, served at the root of a trusted access when given. */
  addinDir?: string | undefined
  /** A module's own token, derived from the hub token (src/shared/signing/module-token); passed in because adapters cannot import shared. */
  moduleToken: (id: string) => string
  /** The proof of a module token for a nonce (src/shared/signing/hub-proof), answered on an access that is not trusted. */
  hubProof: (moduleToken: string, nonce: string) => string
  /** The `/api/v1` router, built once and mounted in every shell. */
  router: ReturnType<typeof apiV1>
  /** The agents' MCP endpoint over the observability record, served on a trusted access when given. */
  mcp?: ((request: Request) => Response | Promise<Response>) | undefined
  /** Called for each authenticated request that reaches the MCP endpoint, before it is answered. */
  onMcpRequest?: (() => void) | undefined
  /** Modules, each served at `/m/<id>/` like the add-in at the root, with the API scopes it declared. */
  modules: readonly {
    id: string
    dir: string
    version: string
    scopes: readonly ApiScope[]
    /** Present for a module that is granted its scopes but never served (an Obsidian plugin). */
    kind?: 'obsidian-plugin'
  }[]
}
