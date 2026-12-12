// The signed list of online keys (docs/keys.md): the root key signs it, the hub trusts what it lists.
// The signing side; verification lives in src/shared/signing, which the hub uses too.
import { execFileSync } from 'node:child_process'
import { createPrivateKey, createPublicKey, generateKeyPairSync, type KeyObject } from 'node:crypto'
import type { Envelope, KeyList, KeyRole } from '../../../src/shared/signing/documents'
import { keyId, rawPublicKey } from '../../../src/shared/signing/keys'
import { VALID_MONTHS } from './key-list.constants'
import { signature } from './key-list.helpers'
import type { KeyEntry, OnlineKeyTarget } from './key-list.types'

/** A new ed25519 key pair. */
export function generateKey(): { publicKey: KeyObject; privateKey: KeyObject } {
  return generateKeyPairSync('ed25519')
}

/** The key list entry for a public key. */
export function entryFor(publicKey: KeyObject, role: KeyRole, scope?: string): KeyEntry {
  const raw = rawPublicKey(publicKey)
  return { id: keyId(raw), role, ...(scope ? { scope } : {}), publicKey: raw.toString('base64') }
}

/** When a key list signed at `now` expires: 13 months later. */
export function listExpiry(now: Date): string {
  const expires = new Date(now)
  expires.setUTCMonth(expires.getUTCMonth() + VALID_MONTHS)
  return expires.toISOString()
}

/** The first key list: version 1, valid for 13 months from `now`. */
export function createKeyList(keys: KeyEntry[], now = new Date()): KeyList {
  return { version: 1, expires: listExpiry(now), keys }
}

/** The root key's detached signature over the canonical key list, base64 (`keys.json.sig`). */
export function signKeyList(list: KeyList, rootPrivateKey: KeyObject): string {
  return signature(list, rootPrivateKey)
}

/** The signature envelope (`<file>.sig`) of a catalog or component.json: the signer's key id and its signature. */
export function signEnvelope(document: unknown, privateKey: KeyObject): Envelope {
  return {
    keyId: keyId(rawPublicKey(createPublicKey(privateKey))),
    signature: signature(document, privateKey)
  }
}

/** The private key whose PKCS#8 PEM is in the environment variable `name` (a GitHub secret in CI). */
export function keyFromEnv(name: string): KeyObject {
  const pem = process.env[name]
  if (!pem) throw new Error(`${name} is not set: it holds the signing key's PKCS#8 PEM`)
  return createPrivateKey(pem)
}

/** Sets an online private key as a GitHub secret through gh's standard input, so it never touches a file. */
export function setGitHubSecret({ repo, secret }: OnlineKeyTarget, pem: string): void {
  execFileSync('gh', ['secret', 'set', secret, '--repo', repo], {
    input: pem,
    stdio: ['pipe', 'inherit', 'inherit']
  })
}
