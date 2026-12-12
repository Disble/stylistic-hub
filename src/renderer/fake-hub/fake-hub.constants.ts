import type { ServerStatus } from '../../shared/bridge'

/** A running server, as most screen tests need it. */
export const RUNNING: ServerStatus = {
  state: 'running',
  version: '0.0.1',
  address: 'https://localhost:41730',
  crashes: 0
}
