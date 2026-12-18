import { createHmac } from 'node:crypto'

/**
 * The proof a module token's holder gives that it knows the token without sending it: HMAC-SHA256 of
 * `hub-proof:<nonce>` keyed by the token as UTF-8 text. The hub answers it on its local plain-HTTP access
 * and the Obsidian plugin checks it before trusting that address (docs/api.md#local-access).
 */
export function hubProof(moduleToken: string, nonce: string): string {
  return createHmac('sha256', moduleToken).update(`hub-proof:${nonce}`).digest('hex')
}
