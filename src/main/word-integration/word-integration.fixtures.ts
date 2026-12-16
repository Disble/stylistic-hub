import 'reflect-metadata'
import * as x509 from '@peculiar/x509'
import { webcrypto } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

x509.cryptoProvider.set(webcrypto as unknown as Parameters<typeof x509.cryptoProvider.set>[0])

/** Writes a self-signed CA certificate (`ca.pem`) into `dir` and returns its path and PEM text. */
export async function writeCa(dir: string): Promise<{ file: string; pem: string }> {
  const keys = (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify'
  ])) as webcrypto.CryptoKeyPair
  const pem = (
    await x509.X509CertificateGenerator.createSelfSigned({
      serialNumber: '01',
      name: 'CN=Test CA',
      notBefore: new Date('2026-10-01T00:00:00Z'),
      notAfter: new Date('2036-10-01T00:00:00Z'),
      keys,
      signingAlgorithm: { name: 'ECDSA', hash: 'SHA-256' }
    })
  ).toString('pem')
  const file = join(dir, 'ca.pem')
  writeFileSync(file, pem)
  return { file, pem }
}
