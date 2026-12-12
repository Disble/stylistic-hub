import type { Catalog } from '../../../shared/signing/documents'

/** One component of the catalog. */
export type CatalogEntry = Catalog['components'][number]

/** What became of an install. */
export type InstallOutcome = { status: 'installed' } | { status: 'failed'; reason: string }
