import type { KeyList } from '../../../src/shared/signing/documents'
import { entryFor, generateKey, ONLINE_KEYS, type OnlineKeyTarget } from '../key-list'
import type { KeyListChange } from './update-key-list.types'

/** A target's name on the command line: its scope, or its role for the catalog key. */
export function targetName(target: OnlineKeyTarget): string {
  return 'scope' in target ? target.scope : target.role
}

/**
 * The entries after the change; a rotation sets the new key's secret first. A rotation adds the new key and keeps
 * the old one, so what the old key already signed (published component.json files) keeps verifying; only a
 * revocation removes a key.
 */
export function changedKeys(
  keys: KeyList['keys'],
  change: KeyListChange,
  setSecret: (target: OnlineKeyTarget, pem: string) => void
): KeyList['keys'] {
  if ('revoke' in change) {
    if (!keys.some((key) => key.id === change.revoke)) throw new Error(`No key ${change.revoke} in the list`)
    return keys.filter((key) => key.id !== change.revoke)
  }
  const target = ONLINE_KEYS.find((candidate) => targetName(candidate) === change.rotate)
  if (!target) throw new Error(`Unknown target ${change.rotate}`)
  const scope = 'scope' in target ? target.scope : undefined
  const key = generateKey()
  setSecret(target, key.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString())
  return [...keys, entryFor(key.publicKey, target.role, scope)]
}
