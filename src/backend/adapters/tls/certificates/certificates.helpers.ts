import 'reflect-metadata'
import { createPrivateKey, randomBytes, webcrypto, X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { id_ce_nameConstraints } from '@peculiar/asn1-x509'
import * as x509 from '@peculiar/x509'
import {
  ALGORITHM,
  CA_LIFETIME,
  DAY,
  FILES,
  LEAF_LIFETIME,
  RENEW_WITHIN,
  LOOPBACK_ONLY
} from './certificates.constants'
import type { StoredCertificates } from './certificates.types'

/**
 * Reads the stored CA, or nothing when its files are missing, unparsable or do not belong
 * together. The leaf files are read as they are; a bad leaf is reissued with the same CA.
 */
export function readStored(dir: string): StoredCertificates | undefined {
  const read = (name: string) => {
    try {
      return readFileSync(join(dir, name), 'utf8')
    } catch {
      return ''
    }
  }
  const stored = {
    caCert: read(FILES.caCert),
    caKey: read(FILES.caKey),
    cert: read(FILES.cert),
    key: read(FILES.key)
  }
  return keyMatches(stored.caCert, stored.caKey) ? stored : undefined
}

/** True when the stored leaf parses, is fresh, was signed by the CA and matches its key. */
export function leafUsable(stored: { caCert: string; cert: string; key: string }, now: Date): boolean {
  try {
    return (
      isFresh(stored.cert, now) && issuedBy(stored.cert, stored.caCert) && keyMatches(stored.cert, stored.key)
    )
  } catch {
    return false
  }
}

/** True when `keyPem` is the private key of the certificate in `certPem`. */
function keyMatches(certPem: string, keyPem: string): boolean {
  try {
    return new X509Certificate(certPem).checkPrivateKey(createPrivateKey(keyPem))
  } catch {
    return false
  }
}

/** True when the certificate is valid now and beyond the renewal window. */
export function isFresh(pem: string, now: Date): boolean {
  const cert = new X509Certificate(pem)
  return new Date(cert.validFrom) <= now && new Date(cert.validTo).getTime() - now.getTime() > RENEW_WITHIN
}

/** True when `leafPem` was signed by the CA in `caPem`. */
function issuedBy(leafPem: string, caPem: string): boolean {
  const leaf = new X509Certificate(leafPem)
  const ca = new X509Certificate(caPem)
  return leaf.checkIssued(ca) && leaf.verify(ca.publicKey)
}

/** A random positive serial number. */
function serialNumber(): string {
  const bytes = randomBytes(16)
  bytes[0] = (bytes[0] ?? 0) & 0x7f
  return bytes.toString('hex')
}

/** Generates a fresh ECDSA key pair that can be exported. */
async function generateKeys(): Promise<webcrypto.CryptoKeyPair> {
  return (await webcrypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify'])) as webcrypto.CryptoKeyPair
}

/** True when the CA certificate carries the loopback-only name constraints. */
export function isLoopbackOnly(caPem: string): boolean {
  return new x509.X509Certificate(caPem).getExtension(id_ce_nameConstraints) !== null
}

/** Creates the self-signed local CA. */
export async function createCa(now: Date) {
  const keys = await generateKeys()
  const certificate = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: serialNumber(),
    name: 'CN=Stylistic Hub Local CA, O=Stylistic Hub',
    notBefore: new Date(now.getTime() - DAY),
    notAfter: new Date(now.getTime() + CA_LIFETIME),
    keys,
    signingAlgorithm: ALGORITHM,
    extensions: [
      new x509.BasicConstraintsExtension(true, 0, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.keyCertSign | x509.KeyUsageFlags.cRLSign, true),
      LOOPBACK_ONLY,
      await x509.SubjectKeyIdentifierExtension.create(keys.publicKey)
    ]
  })
  return { certificate, keys }
}

/** Creates the localhost server certificate, signed by the CA. */
export async function createLeaf(ca: x509.X509Certificate, caKey: webcrypto.CryptoKey, now: Date) {
  const keys = await generateKeys()
  const certificate = await x509.X509CertificateGenerator.create({
    serialNumber: serialNumber(),
    subject: 'CN=localhost',
    issuer: ca.subject,
    notBefore: new Date(now.getTime() - DAY),
    notAfter: new Date(now.getTime() + LEAF_LIFETIME),
    signingKey: caKey,
    publicKey: keys.publicKey,
    signingAlgorithm: ALGORITHM,
    extensions: [
      new x509.BasicConstraintsExtension(false, undefined, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.digitalSignature, true),
      new x509.ExtendedKeyUsageExtension([x509.ExtendedKeyUsage.serverAuth]),
      new x509.SubjectAlternativeNameExtension([
        { type: 'dns', value: 'localhost' },
        { type: 'ip', value: '127.0.0.1' },
        { type: 'ip', value: '::1' }
      ]),
      await x509.AuthorityKeyIdentifierExtension.create(ca)
    ]
  })
  return { cert: certificate.toString('pem'), key: await exportPrivateKey(keys.privateKey) }
}

/** PKCS#8 PEM of a private key. */
export async function exportPrivateKey(key: webcrypto.CryptoKey): Promise<string> {
  const der = await webcrypto.subtle.exportKey('pkcs8', key)
  return x509.PemConverter.encode(der, 'PRIVATE KEY')
}

/** Imports a stored PKCS#8 PEM private key for signing. */
export async function importPrivateKey(pem: string): Promise<webcrypto.CryptoKey> {
  const der = x509.PemConverter.decode(pem)[0]
  if (!der) throw new Error('Empty private key file')
  return webcrypto.subtle.importKey('pkcs8', der, ALGORITHM, true, ['sign'])
}
