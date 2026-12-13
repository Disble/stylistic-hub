import type { HubBridge, ServerStatus } from '../../../shared/bridge'

/** A server whose status a test moves through its lifecycle, as the main process does with `server:status`. */
export interface ServerLifecycle {
  /** The `server` area of the bridge: `fakeHub({ server })`. */
  server: Pick<HubBridge['server'], 'status' | 'onStatus'>
  /** Moves the server to `status` and tells every listener. */
  set: (status: ServerStatus) => void
}
