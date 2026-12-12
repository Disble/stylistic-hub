import { readFileSync } from 'node:fs'
import { request } from 'node:https'
import type { HubCall, HubConnection, HubResponse } from './hub-api.types'

/**
 * Calls the backend over HTTPS with the hub token, the loopback Host the API requires and the hub CA as the
 * only trusted root. node:https, because global fetch takes no CA without a dispatcher package and
 * Electron's net.fetch trusts only Windows' store, which may not hold the hub CA yet.
 *
 * With `leafFile` the call runs in pinned-leaf mode (docs/health-check-tls.md): it trusts exactly the managed
 * `localhost.pem` instead of the CA, because the hub runtime cannot verify the CA's IP name constraints. The
 * file is reread on every call, so a leaf renewal takes effect on the next one; a missing or unreadable leaf
 * rejects the call, never falling back to the CA. Hostname and expiry validation stay on in both modes.
 *
 * Resolves the status and the body text of any answer; it rejects only when the server cannot be reached,
 * the TLS trust fails or the call times out.
 */
export function hubCall(
  { port, token, caFile, leafFile }: HubConnection,
  { path, method = 'GET', body, timeoutMs }: HubCall
): Promise<HubResponse> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body)
    const headers: Record<string, string | number> = {
      authorization: `Bearer ${token}`,
      host: `localhost:${port}`
    }
    if (payload !== undefined) {
      headers['content-type'] = 'application/json'
      headers['content-length'] = Buffer.byteLength(payload)
    }
    const call = request(
      {
        host: 'localhost',
        port,
        path,
        method,
        ca: readFileSync(leafFile ?? caFile),
        allowPartialTrustChain: leafFile !== undefined,
        rejectUnauthorized: true,
        headers,
        timeout: timeoutMs
      },
      (response) => {
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('error', reject)
        response.on('end', () =>
          resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') })
        )
      }
    )
    call.on('timeout', () => call.destroy(new Error('timeout')))
    call.on('error', reject)
    call.end(payload)
  })
}
