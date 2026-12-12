import type { Catalog, KeyList } from '../../../shared/signing/documents'

/** What the engine needs from the outside world: HTTP, the components directory and the time. */
export interface EngineContext {
  /** The WHATWG fetch. */
  fetch: typeof fetch
  /** `<userData>/components`. */
  root: string
  /** The current time. */
  now: () => Date
  /** The server's database, for the schema guard on server installs (odd/tasks/channels.md S2); none: no guard. */
  database?: string
}

/** A verified catalog and the key list that vouches for its keys, or why there is none. */
export type CatalogCheck =
  { status: 'ok'; catalog: Catalog; keys: KeyList } | { status: 'rejected'; reason: string }
