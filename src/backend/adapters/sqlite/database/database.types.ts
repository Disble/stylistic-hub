/**
 * A schema migration. An `expand` one only adds, so the previous release still reads the database
 * and `minReaderSchema` stays; a `contract` one may break it, so it raises `minReaderSchema` to its
 * own version (docs/architecture.md, D7).
 */
export interface Migration {
  readonly kind: 'expand' | 'contract'
  readonly sql: string
}
