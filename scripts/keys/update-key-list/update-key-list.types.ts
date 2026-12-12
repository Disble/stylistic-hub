/** What to change: rotate a target's key (named by its scope, or `catalog`), or revoke a key by id. */
export type KeyListChange = { rotate: string } | { revoke: string }
