import type { StatusRequest } from './health-check'
import { hubCall } from './hub-api'

/**
 * `GET https://localhost:<port><path>` (default `/api/v1/status`) with the hub token, the loopback Host the API requires and the
 * hub CA as the only trusted root, through the same client the profiles use (`hubCall`).
 *
 * With `leafFile` the request runs in health-only pinned-leaf mode (docs/health-check-tls.md): it trusts
 * exactly the managed `localhost.pem` instead of the CA, because the hub runtime cannot verify the CA's
 * IP name constraints. The file is reread on every attempt, so a leaf renewal takes effect on the next
 * poll; a missing or unreadable leaf rejects the attempt, never falling back to the CA. Hostname and
 * expiry validation stay on in both modes.
 */
export function hubStatusRequest({
  port,
  token,
  caFile,
  leafFile,
  path = '/api/v1/status'
}: {
  port: number
  token: string
  caFile: string
  /** The managed leaf to pin for a health check; undefined keeps trusting the CA. */
  leafFile?: string | undefined
  /** Another path, such as a module's `/m/<id>/taskpane.html`. */
  path?: string
}): StatusRequest {
  // A request that hangs longer than this counts as a failed attempt.
  const timeoutMs = 5000
  return async () => (await hubCall({ port, token, caFile, leafFile }, { path, timeoutMs })).status
}
