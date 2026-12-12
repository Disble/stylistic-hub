import type { ServerStatus } from '../../shared/bridge'

/** A running server, as most screen tests need it. */
export const RUNNING: ServerStatus = {
  state: 'running',
  version: '0.0.1',
  address: 'https://localhost:41730',
  crashes: 0
}

/** A server the hub has just launched and that does not listen yet. */
export const STARTING: ServerStatus = { ...RUNNING, state: 'starting' }

/** A server that exited and that the hub starts again. */
export const RESTARTING: ServerStatus = { ...RUNNING, state: 'restarting', crashes: 1, restartInMs: 1000 }

/** What the main process throws while the server does not listen, as the renderer receives it over IPC. */
export const UNREACHABLE_MESSAGE =
  "Error invoking remote method 'hub:profiles:list': Error: The hub server could not be reached (ECONNREFUSED)."
