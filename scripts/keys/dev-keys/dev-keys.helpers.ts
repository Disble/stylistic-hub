import type { KeyObject } from 'node:crypto'

/** A JSON document as written to disk. */
export function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

/** An unencrypted PKCS#8 PEM. */
export function pem(key: KeyObject): string {
  return key.export({ type: 'pkcs8', format: 'pem' }).toString()
}
