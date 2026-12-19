import type { ApiScope } from '../adapters/http/module-tokens'
import type { OBSIDIAN_PLUGIN_KIND } from '../../shared/module-kinds'

/**
 * A module the backend knows: an Office add-in is served at `/m/<id>/` (no `kind`); an Obsidian plugin
 * (`kind`) is only granted its scopes. `version` is the one its manifest names, `scopes` the API scopes it declared.
 */
export interface ServedModule {
  id: string
  dir: string
  version: string
  scopes: ApiScope[]
  kind?: typeof OBSIDIAN_PLUGIN_KIND
}
