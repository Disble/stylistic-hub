import { randomBytes, webcrypto } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:https'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import 'reflect-metadata'
import * as x509 from '@peculiar/x509'
import type { HubConnection } from '../hub-api.types'

/** The token the fixture server expects, never a real secret. */
const FIXTURE_TOKEN = '0'.repeat(64)

/** What the fixture server saw of one request. */
export interface SeenRequest {
  method: string | undefined
  url: string | undefined
  authorization: string | undefined
  host: string | undefined
  contentType: string | undefined
  body: string
}

/** What a fixture route answers. */
export interface Answer {
  status: number
  /** Sent as JSON unless it is a string, which goes out as is. */
  body?: unknown
  /** Holds the answer for this long, to exercise timeouts. */
  delayMs?: number
  /**
   * Answers as an event stream instead of `body`: one write per piece, `streamGapMs` apart (the pieces may cut
   * a frame in two), and keeps the connection open `streamKeepOpenMs` after the last.
   */
  stream?: (string | Buffer)[]
  streamGapMs?: number
  streamKeepOpenMs?: number
}

/** A running fixture server and the connection that reaches it. */
export interface FixtureServer {
  connection: HubConnection
  seen: SeenRequest[]
  /** Stops listening but keeps the certificate files, so a call fails to connect rather than to read them. */
  stop(): Promise<void>
  /** Stops listening and removes the certificate files. */
  close(): Promise<void>
}

/**
 * Starts an HTTPS server on localhost with a fresh self-signed certificate that doubles as the CA file,
 * and answers every request with `answer(request)`. It records each request that passed the TLS handshake.
 */
export async function startFixtureServer(
  answer: (request: SeenRequest) => Answer,
  options: { pinLeaf?: boolean } = {}
): Promise<FixtureServer> {
  x509.cryptoProvider.set(webcrypto as unknown as Parameters<typeof x509.cryptoProvider.set>[0])
  const keys = (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify'
  ])) as webcrypto.CryptoKeyPair
  const serial = randomBytes(16)
  serial[0] = (serial[0] ?? 0) & 0x7f
  const certificate = await x509.X509CertificateGenerator.createSelfSigned({
    serialNumber: serial.toString('hex'),
    name: 'CN=localhost',
    notBefore: new Date(Date.now() - 1000),
    notAfter: new Date(Date.now() + 86_400_000),
    keys,
    signingAlgorithm: { name: 'ECDSA', hash: 'SHA-256' },
    extensions: [new x509.SubjectAlternativeNameExtension([{ type: 'dns', value: 'localhost' }])]
  })
  const cert = certificate.toString('pem')
  const key = x509.PemConverter.encode(
    await webcrypto.subtle.exportKey('pkcs8', keys.privateKey),
    'PRIVATE KEY'
  )
  const dir = mkdtempSync(join(tmpdir(), 'hub-api-'))
  const certFile = join(dir, 'localhost.pem')
  writeFileSync(certFile, cert)

  const seen: SeenRequest[] = []
  const server: Server = createServer({ key, cert }, (req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      const request: SeenRequest = {
        method: req.method,
        url: req.url,
        authorization: req.headers['authorization'],
        host: req.headers['host'],
        contentType: req.headers['content-type'],
        body: Buffer.concat(chunks).toString('utf8')
      }
      seen.push(request)
      const { status, body, delayMs = 0, stream, streamGapMs = 5, streamKeepOpenMs = 0 } = answer(request)
      if (stream) {
        res.writeHead(status, { 'content-type': 'text/event-stream' })
        stream.forEach((piece, index) => setTimeout(() => res.write(piece), index * streamGapMs))
        setTimeout(() => res.end(), stream.length * streamGapMs + streamKeepOpenMs)
        return
      }
      setTimeout(() => {
        res.writeHead(status, { 'content-type': typeof body === 'string' ? 'text/html' : 'application/json' })
        res.end(body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body))
      }, delayMs)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const port = (server.address() as AddressInfo).port
  return {
    connection: {
      port,
      token: FIXTURE_TOKEN,
      caFile: certFile,
      leafFile: options.pinLeaf ? certFile : undefined
    },
    seen,
    stop: async () => {
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
    },
    close: async () => {
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
      rmSync(dir, { recursive: true, force: true })
    }
  }
}
