import { readFileSync } from 'node:fs'
import { request } from 'node:https'
import { StringDecoder } from 'node:string_decoder'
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
 * the TLS trust fails, the call times out or its `signal` aborts it. With `onData`, the body of a successful
 * answer is not kept: each piece of text goes to `onData` as it arrives (a server-sent event stream), and the
 * resolved body is empty. An error answer is still resolved whole, so its problem can be read.
 */
export function hubCall(
  { port, token, caFile, leafFile }: HubConnection,
  { path, method = 'GET', body, timeoutMs, deadlineMs, signal }: HubCall,
  onData?: (text: string) => void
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
        timeout: timeoutMs,
        signal
      },
      (response) => {
        const status = response.statusCode ?? 0
        const streaming = onData !== undefined && status >= 200 && status < 300
        const decoder = new StringDecoder('utf8')
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => {
          if (streaming) onData(decoder.write(chunk))
          else chunks.push(chunk)
        })
        response.on('error', reject)
        // A connection cut short ends the response without `end`; what was read is not the whole answer.
        response.on('aborted', () => reject(new Error('The connection closed before the answer ended.')))
        response.on('end', () => {
          if (streaming) onData(decoder.end())
          resolve({ status, body: streaming ? '' : Buffer.concat(chunks).toString('utf8') })
        })
      }
    )
    call.on('timeout', () => call.destroy(new Error('timeout')))
    call.on('error', reject)
    // `timeout` only counts silence; a stream that keeps talking also needs a limit on the whole call.
    if (deadlineMs !== undefined) {
      const deadline = setTimeout(() => call.destroy(new Error('timeout')), deadlineMs)
      call.on('close', () => clearTimeout(deadline))
    }
    call.end(payload)
  })
}
