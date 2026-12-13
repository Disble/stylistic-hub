import { afterEach, describe, expect, it } from 'vitest'
import type { FastModeState } from '../../../shared/bridge'
import { createFastModeApi } from './fast-mode-api'
import {
  startFixtureServer,
  type Answer,
  type FixtureServer,
  type SeenRequest
} from '../__tests__/hub-server'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** The switch as the server answers it. */
const STATE: FastModeState = { enabled: true, supported: true, model: 'openai/gpt-5.6-mini' }

/** Starts a fixture server and the fast-mode API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createFastModeApi(server.connection), seen: server.seen }
}

describe('fast mode api', () => {
  it('reads the switch with the hub token', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: STATE }))

    await expect(api.get()).resolves.toEqual(STATE)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/preferences/fast-mode']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('reports an older server, which has no such route, as unavailable', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'Not found.' } }))

    await expect(api.get()).resolves.toBeUndefined()
  })

  it('rejects any other failure with the API detail', async () => {
    const { api } = await setup(() => ({ status: 500, body: { status: 500, detail: 'It broke.' } }))

    await expect(api.get()).rejects.toThrow('It broke.')
  })

  it('rejects an answer that is not the switch', async () => {
    const { api } = await setup(() => ({ status: 200, body: { enabled: 'yes' } }))

    await expect(api.get()).rejects.toThrow('The hub server answered something this hub does not understand.')
  })

  it('saves the switch with a JSON body and returns the new state', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: { ...STATE, enabled: false } }))

    await expect(api.set(false)).resolves.toEqual({ ...STATE, enabled: false })

    expect(seen[0]).toMatchObject({
      method: 'PUT',
      url: '/api/v1/preferences/fast-mode',
      contentType: 'application/json'
    })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ enabled: false })
  })

  it('rejects a save an older server cannot take, instead of reporting it unavailable', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'Not found.' } }))

    await expect(api.set(true)).rejects.toThrow('Not found.')
  })
})
