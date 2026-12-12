// @peculiar/x509 resolves its parsers through tsyringe, which needs this polyfill loaded first.
import 'reflect-metadata'
import { webcrypto } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as x509 from '@peculiar/x509'
import { FILES } from './certificates.constants'
import {
  createCa,
  createLeaf,
  exportPrivateKey,
  importPrivateKey,
  isFresh,
  isLoopbackOnly,
  leafUsable,
  readStored
} from './certificates.helpers'
import type { HubCertificates } from './certificates.types'

x509.cryptoProvider.set(webcrypto as unknown as Parameters<typeof x509.cryptoProvider.set>[0])

/**
 * Loads the hub's local CA and localhost certificate from `dir`, creating or renewing them as
 * needed. The leaf is renewed with the same CA, so Windows keeps trusting it.
 */
export async function ensureCertificates(dir: string, now = new Date()): Promise<HubCertificates> {
  mkdirSync(dir, { recursive: true })
  const stored = readStored(dir)

  // A CA written before the name constraints existed is replaced before anyone trusts it.
  if (stored && isFresh(stored.caCert, now) && isLoopbackOnly(stored.caCert)) {
    if (leafUsable(stored, now)) {
      return { key: stored.key, cert: stored.cert, caCert: stored.caCert }
    }
    const caKey = await importPrivateKey(stored.caKey)
    const ca = new x509.X509Certificate(stored.caCert)
    const leaf = await createLeaf(ca, caKey, now)
    writeFileSync(join(dir, FILES.cert), leaf.cert)
    writeFileSync(join(dir, FILES.key), leaf.key)
    return { ...leaf, caCert: stored.caCert }
  }

  const ca = await createCa(now)
  const leaf = await createLeaf(ca.certificate, ca.keys.privateKey, now)
  const caCert = ca.certificate.toString('pem')
  writeFileSync(join(dir, FILES.caCert), caCert)
  writeFileSync(join(dir, FILES.caKey), await exportPrivateKey(ca.keys.privateKey))
  writeFileSync(join(dir, FILES.cert), leaf.cert)
  writeFileSync(join(dir, FILES.key), leaf.key)
  return { ...leaf, caCert }
}
