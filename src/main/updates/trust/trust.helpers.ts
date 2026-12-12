/** The raw ed25519 public key in a `*.pub` file (`{ id, publicKey }`, base64). */
export function rawKey(file: string): Buffer {
  return Buffer.from((JSON.parse(file) as { publicKey: string }).publicKey, 'base64')
}
