import type { Catalog } from '../../../src/shared/signing/documents'

/** `catalog/catalog.source.json`: the catalog without what signing stamps. */
export type CatalogSource = Omit<Catalog, 'serial' | 'expires'>
