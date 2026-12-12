/** Why a key list is rejected. */
export type KeyListRejection = 'bad_signature' | 'invalid_list' | 'replayed' | 'expired'
/** Why a catalog is rejected. */
export type CatalogRejection = 'unknown_key' | 'wrong_role' | 'bad_signature' | 'rollback' | 'expired'
/** Why a component.json is rejected. */
export type ComponentRejection = 'unknown_key' | 'wrong_role' | 'wrong_scope' | 'bad_signature'
/** Why a downloaded artifact is rejected. */
export type ArtifactRejection = 'size_mismatch' | 'sha256_mismatch'
