import type { KeyObject } from 'node:crypto'

/** Value of `--name <value>` on the command line. */
export function option(name: string): string | undefined {
  const index = process.argv.indexOf(name)
  return index === -1 ? undefined : process.argv[index + 1]
}

/** An encrypted PKCS#8 PEM of a root private key. */
export function encrypted(key: KeyObject, passphrase: string): string {
  return key.export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase }).toString()
}
