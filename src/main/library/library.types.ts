import type { CatalogEntry } from '../updates/install'

/** The part of a successful check the library reads. */
export type Verified = { catalog: { components: CatalogEntry[] }; installId: string }
