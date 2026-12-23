import { createServer } from 'node:net'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { waitForListen } from './backend-host.helpers'

/** A free loopback port, found by listening on port 0 and letting go of it. */
async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  await new Promise((resolve) => server.close(resolve))
  return port
}

describe('waitForListen', () => {
  it('resolves true shortly after something starts listening on the port', async () => {
    const port = await freePort()
    const waiting = waitForListen(port, new AbortController().signal, 10)
    await new Promise((resolve) => setTimeout(resolve, 50))
    const server = createServer()
    await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))

    await expect(waiting).resolves.toBe(true)
    await new Promise((resolve) => server.close(resolve))
  })

  it('resolves false when aborted while nothing listens', async () => {
    const port = await freePort()
    const abort = new AbortController()
    const waiting = waitForListen(port, abort.signal, 10)
    setTimeout(() => abort.abort(), 40)

    await expect(waiting).resolves.toBe(false)
  })
})
