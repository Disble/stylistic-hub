import { afterEach, describe, expect, it } from 'vitest'
import { hubCall } from './hub-call'
import { startFixtureServer, type FixtureServer } from './__tests__/hub-server'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** Starts a fixture server that stays open until the test ends. */
async function serve(...args: Parameters<typeof startFixtureServer>): Promise<FixtureServer> {
  const server = await startFixtureServer(...args)
  open.push(server)
  return server
}

describe('hubCall', () => {
  it('sends the method, JSON body, token and loopback Host, and resolves status and body text', async () => {
    const { connection, seen } = await serve(() => ({ status: 201, body: { ok: true } }))

    const response = await hubCall(connection, {
      path: '/api/v1/things?x=1',
      method: 'PUT',
      body: { a: 'ñ' },
      timeoutMs: 5000
    })

    expect(response).toEqual({ status: 201, body: '{"ok":true}' })
    expect(seen).toEqual([
      {
        method: 'PUT',
        url: '/api/v1/things?x=1',
        authorization: `Bearer ${connection.token}`,
        host: `localhost:${connection.port}`,
        contentType: 'application/json',
        body: '{"a":"ñ"}'
      }
    ])
  })

  it('sends a GET with no body and no content type by default', async () => {
    const { connection, seen } = await serve(() => ({ status: 200, body: '<html></html>' }))

    const response = await hubCall(connection, { path: '/x', timeoutMs: 5000 })

    expect(response).toEqual({ status: 200, body: '<html></html>' })
    expect(seen[0]).toMatchObject({ method: 'GET', contentType: undefined, body: '' })
  })

  it('resolves a non-2xx answer instead of rejecting', async () => {
    const { connection } = await serve(() => ({ status: 404, body: { code: 'not_found' } }))

    await expect(hubCall(connection, { path: '/x', timeoutMs: 5000 })).resolves.toEqual({
      status: 404,
      body: '{"code":"not_found"}'
    })
  })

  it('trusts the pinned leaf in leaf mode', async () => {
    const { connection } = await serve(() => ({ status: 200 }), { pinLeaf: true })

    await expect(hubCall(connection, { path: '/x', timeoutMs: 5000 })).resolves.toMatchObject({ status: 200 })
  })

  it('rejects with `timeout` when the server answers too late', async () => {
    const { connection } = await serve(() => ({ status: 200, delayMs: 400 }))

    await expect(hubCall(connection, { path: '/x', timeoutMs: 50 })).rejects.toThrow('timeout')
  })

  it('rejects when nothing listens', async () => {
    const stopped = await serve(() => ({ status: 200 }))
    await stopped.stop()
    const { connection } = stopped

    await expect(hubCall(connection, { path: '/x', timeoutMs: 1000 })).rejects.toMatchObject({
      code: 'ECONNREFUSED'
    })
  })

  it('hands the pieces of a successful event stream to onData as they arrive, keeping no body', async () => {
    const { connection } = await serve(() => ({ status: 200, stream: ['one ', 'two ', 'ñ'] }))
    const pieces: string[] = []

    const response = await hubCall(connection, { path: '/x', timeoutMs: 5000 }, (text) => pieces.push(text))

    expect(response).toEqual({ status: 200, body: '' })
    expect(pieces.join('')).toBe('one two ñ')
    expect(pieces.length).toBeGreaterThan(1)
  })

  it('still resolves an error answer whole when it asked for a stream', async () => {
    const { connection } = await serve(() => ({ status: 409, body: { detail: 'No model.' } }))
    const pieces: string[] = []

    const response = await hubCall(connection, { path: '/x', timeoutMs: 5000 }, (text) => pieces.push(text))

    expect(response.status).toBe(409)
    expect(JSON.parse(response.body)).toEqual({ detail: 'No model.' })
    expect(pieces).toEqual([])
  })

  it('rejects with `timeout` when a stream outlasts the deadline, though it keeps sending', async () => {
    const { connection } = await serve(() => ({
      status: 200,
      stream: Array.from({ length: 40 }, () => 'x'),
      streamGapMs: 20
    }))

    await expect(
      hubCall(connection, { path: '/x', timeoutMs: 5000, deadlineMs: 100 }, () => undefined)
    ).rejects.toThrow('timeout')
  })

  it('rejects a stream the server cut off before it ended', async () => {
    const { connection } = await serve(() => ({ status: 200, stream: ['partial'], streamKeepOpenMs: 5000 }))
    const call = hubCall(connection, { path: '/x', timeoutMs: 5000 }, () => undefined)
    setTimeout(() => open[0]?.stop(), 150)

    await expect(call).rejects.toThrow()
  })
})
