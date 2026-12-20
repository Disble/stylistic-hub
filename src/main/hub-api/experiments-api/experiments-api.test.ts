import { afterEach, describe, expect, it } from 'vitest'
import {
  startFixtureServer,
  type Answer,
  type FixtureServer,
  type SeenRequest
} from '../__tests__/hub-server'
import { createExperimentsApi } from './experiments-api'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** The test the server answers: planned, with its estimate. */
const TEST = {
  id: 't1',
  experimentId: 'e1',
  analysisId: 'a1',
  parts: [{ chunkId: 'c1', part: 0 }],
  edits: [],
  watchedSuggestionId: null,
  state: 'planned',
  estimate: { cost: 0.2, tokens: 900, requests: 3 },
  result: null,
  error: null,
  createdAt: '2026-12-19T22:00:00.000Z',
  finishedAt: null
}

/** The experiment the server answers. */
const EXPERIMENT = {
  id: 'e1',
  name: 'Dialogue dash',
  state: 'open',
  problem: null,
  createdAt: '2026-12-19T22:00:00.000Z',
  updatedAt: '2026-12-19T22:00:00.000Z'
}

/** Starts a fixture server and the experiments API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createExperimentsApi(server.connection), seen: server.seen }
}

describe('experiments api', () => {
  it('reads the list with the hub token', async () => {
    const summary = { ...EXPERIMENT, testsRun: 1, planned: 2, cost: 0.1 }
    const { api, seen } = await setup(() => ({ status: 200, body: { experiments: [summary] } }))

    await expect(api.list()).resolves.toEqual([summary])

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/experiments']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('reads one experiment by its id, encoded', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: { ...EXPERIMENT, tests: [TEST] } }))

    await expect(api.get('e 1')).resolves.toMatchObject({ id: 'e1', tests: [{ id: 't1', state: 'planned' }] })

    expect(seen[0]?.url).toBe('/api/v1/experiments/e%201')
  })

  it('hands on the suggestions a finished test added, so the screen can count them', async () => {
    const comparison = {
      watched: null,
      accepted: 3,
      acceptedLost: 1,
      sameReplacement: 2,
      rejected: 1,
      rejectedBack: 0,
      totalBefore: 4,
      totalNow: 5,
      added: [{ anchor: 'x' }, { anchor: 'y' }],
      label: null
    }
    const done = {
      ...TEST,
      state: 'done',
      result: {
        cost: 0.1,
        tokens: 10,
        requests: 1,
        parts: [{ chunkId: 'c1', part: 0, comparison, fromCurrent: [] }]
      }
    }
    const { api } = await setup(() => ({ status: 200, body: { ...EXPERIMENT, tests: [done] } }))

    const { tests } = await api.get('e1')

    expect(tests[0]?.result?.parts[0]?.comparison.added).toEqual([{ anchor: 'x' }, { anchor: 'y' }])
  })

  it('starts a test with a POST on its own path and answers it', async () => {
    const running = { ...TEST, state: 'running' }
    const { api, seen } = await setup(() => ({ status: 200, body: running }))

    await expect(api.startTest('t1')).resolves.toEqual(running)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['POST', '/api/v1/experiments/tests/t1/start']])
  })

  it('rejects a refusal with the API detail, and an answer that is not an experiment', async () => {
    const refused = await setup(() => ({
      status: 409,
      body: { status: 409, detail: 'Test t1 was already run. Repeat it instead.' }
    }))
    const odd = await setup(() => ({ status: 200, body: { experiments: [{ id: 1 }] } }))

    await expect(refused.api.startTest('t1')).rejects.toThrow('Test t1 was already run. Repeat it instead.')
    await expect(odd.api.list()).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })
})
