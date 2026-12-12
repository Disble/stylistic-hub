import type { Envelope, KeyList, KeyRole } from '../documents'
import { keyId, signedBy } from '../keys'

/** Whether every key id is unique and is the id of its entry's raw 32-byte public key. */
export function wellFormed(list: KeyList): boolean {
  const ids = new Set(list.keys.map((entry) => entry.id))
  return (
    ids.size === list.keys.length &&
    list.keys.every((entry) => {
      const raw = Buffer.from(entry.publicKey, 'base64')
      return raw.length === 32 && keyId(raw) === entry.id
    })
  )
}

/** The envelope's signer if the key list names it with `role` and it signed `document`, else why not. */
export function checkSigner(
  document: unknown,
  envelope: Envelope,
  list: KeyList,
  role: KeyRole
): KeyList['keys'][number] | 'unknown_key' | 'wrong_role' | 'bad_signature' {
  const key = list.keys.find((entry) => entry.id === envelope.keyId)
  if (!key) return 'unknown_key'
  if (key.role !== role) return 'wrong_role'
  if (!signedBy(document, envelope.signature, Buffer.from(key.publicKey, 'base64'))) return 'bad_signature'
  return key
}
