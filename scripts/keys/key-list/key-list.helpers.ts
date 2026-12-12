import { sign, type KeyObject } from 'node:crypto'
import { canonicalJson } from '../../../src/shared/signing/keys'

/** A signature over a document's canonical JSON, base64. */
export function signature(document: unknown, privateKey: KeyObject): string {
  return sign(null, Buffer.from(canonicalJson(document)), privateKey).toString('base64')
}
