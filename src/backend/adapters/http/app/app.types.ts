import type { ApiV1Options } from '../api-v1'
import type { ApiScope } from '../module-tokens'

/** What the HTTP adapter needs from the composition root. */
export interface HttpAppOptions extends ApiV1Options {
  /** Per-install secret: the bearer token of the add-in at the root, valid on every API route. */
  token: string
  /** Port the task pane and the API share, fixed by the add-in manifest. */
  port: number
  /** stylistic-addon's build, served at the root when given. */
  addinDir?: string | undefined
  /** A module's own token, derived from the hub token (src/shared/signing/module-token); passed in because adapters cannot import shared. */
  moduleToken: (id: string) => string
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
