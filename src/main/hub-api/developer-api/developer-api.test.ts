import { afterEach, describe, expect, it } from 'vitest'
import type { DeveloperSwitches } from '../../../shared/bridge'
import { createDeveloperApi } from './developer-api'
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

/** The switches as the server answers them. */
const SWITCHES: DeveloperSwitches = { metrics: true, experiments: false }

/** The file the agent's token is in. */
const TOKEN_FILE = 'C:\\Users\\Ana\\AppData\\Roaming\\stylistic-hub\\agent-token'

/** Starts a fixture server and the developer API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createDeveloperApi(server.connection, TOKEN_FILE), seen: server.seen, server }
}

describe('developer api', () => {
  it('reads the switches with the hub token', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: SWITCHES }))

    await expect(api.get()).resolves.toEqual(SWITCHES)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/developer/switches']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('saves the switches given with a JSON body and returns both', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: SWITCHES }))

    await expect(api.set({ metrics: true })).resolves.toEqual(SWITCHES)

    expect(seen[0]).toMatchObject({
      method: 'PUT',
      url: '/api/v1/developer/switches',
      contentType: 'application/json'
    })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ metrics: true })
  })

  it('rejects a failure with the API detail, and an answer that is not the switches', async () => {
    const failing = await setup(() => ({ status: 500, body: { status: 500, detail: 'It broke.' } }))
    const odd = await setup(() => ({ status: 200, body: { metrics: 'yes' } }))

    await expect(failing.api.get()).rejects.toThrow('It broke.')
    await expect(odd.api.get()).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })

  it('answers the agent connection: the MCP address of this hub, the token file and the last request', async () => {
    const { api, seen, server } = await setup(() => ({
      status: 200,
      body: { lastRequestAt: '2026-12-19T10:05:00.000Z' }
    }))

    await expect(api.agent()).resolves.toEqual({
      address: `https://localhost:${server.connection.port}/api/v1/observability/mcp`,
      tokenFile: TOKEN_FILE,
      lastRequestAt: '2026-12-19T10:05:00.000Z'
    })

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/observability/agent']])
  })

  it('says no request yet when the server has none', async () => {
    const { api } = await setup(() => ({ status: 200, body: { lastRequestAt: null } }))

    await expect(api.agent()).resolves.toMatchObject({ lastRequestAt: null })
  })

  it('rejects an answer that is not the agent connection', async () => {
    const { api } = await setup(() => ({ status: 200, body: { lastRequestAt: 5 } }))

    await expect(api.agent()).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })
})
