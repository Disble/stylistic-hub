import { connect } from 'node:net'

/** One try to connect to the loopback port; true when something accepts. */
function accepts(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ port, host: '127.0.0.1' })
    socket.once('connect', () => (socket.destroy(), resolve(true)))
    socket.once('error', () => (socket.destroy(), resolve(false)))
  })
}

/**
 * Resolves true as soon as something accepts connections on the loopback `port`, trying every `intervalMs`;
 * false when `signal` aborts first (the process it waits for exited). A local refused connection costs nothing.
 */
export async function waitForListen(port: number, signal: AbortSignal, intervalMs = 100): Promise<boolean> {
  while (!signal.aborted) {
    if (await accepts(port)) return true
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
  return false
}
