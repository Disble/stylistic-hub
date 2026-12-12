import type { ApiScope } from '../adapters/http/module-tokens'

/** A module the backend serves at `/m/<id>/`, the version its manifest names and the API scopes it declared. */
export interface ServedModule {
  id: string
  dir: string
  version: string
  scopes: ApiScope[]
}
