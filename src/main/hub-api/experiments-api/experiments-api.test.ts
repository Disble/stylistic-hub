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
  expects: null,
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
  question: null,
  createdAt: '2026-12-19T22:00:00.000Z',
  updatedAt: '2026-12-19T22:00:00.000Z'
}

/** The fixture without one property, as an older server answers. */
function omitting<T extends object, K extends keyof T>(fixture: T, key: K): Omit<T, K> {
  const copy = { ...fixture }
  Reflect.deleteProperty(copy, key)
  return copy as Omit<T, K>
}

/** Starts a fixture server and the experiments API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createExperimentsApi(server.connection), seen: server.seen }
}

describe('experiments api', () => {
  it('reads the list with the hub token', async () => {
    const summary = { ...EXPERIMENT, testsRun: 1, planned: 2, cost: 0.1, kept: null }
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

  it('reads the question of an older server’s list as null when it is omitted, and refuses a malformed one', async () => {
    const legacy = omitting({ ...EXPERIMENT, testsRun: 1, planned: 0, cost: 0, kept: null }, 'question')
    const missing = await setup(() => ({ status: 200, body: { experiments: [legacy] } }))
    const malformed = await setup(() => ({
      status: 200,
      body: { experiments: [{ ...legacy, question: 42 }] }
    }))

    await expect(missing.api.list()).resolves.toEqual([{ ...legacy, question: null }])
    await expect(malformed.api.list()).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })

  it('reads the question and expectations of an older server’s detail as null when omitted, and refuses malformed ones', async () => {
    const legacyExperiment = omitting(EXPERIMENT, 'question')
    const legacyTest = omitting(TEST, 'expects')
    const missing = await setup(() => ({ status: 200, body: { ...legacyExperiment, tests: [legacyTest] } }))
    const badQuestion = await setup(() => ({
      status: 200,
      body: { ...legacyExperiment, question: 7, tests: [legacyTest] }
    }))
    const badExpectation = await setup(() => ({
      status: 200,
      body: { ...legacyExperiment, tests: [{ ...legacyTest, expects: 7 }] }
    }))

    await expect(missing.api.get('e1')).resolves.toMatchObject({
      id: 'e1',
      question: null,
      tests: [{ id: 't1', expects: null }]
    })
    await expect(badQuestion.api.get('e1')).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
    await expect(badExpectation.api.get('e1')).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })

  it('hands on the question and what the agent expects of each test, and null where it gave neither', async () => {
    const asked = { ...EXPERIMENT, question: 'Does the dash stay?' }
    const tests = [
      { ...TEST, expects: 'It stays.' },
      { ...TEST, id: 't2', expects: null }
    ]
    const { api } = await setup(() => ({ status: 200, body: { ...asked, tests } }))

    const read = await api.get('e1')

    expect(read.question).toBe('Does the dash stay?')
    expect(read.tests.map(({ expects }) => expects)).toEqual(['It stays.', null])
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

  it('closes an experiment with a POST on its own path and answers it closed', async () => {
    const closed = { ...EXPERIMENT, state: 'closed', tests: [] }
    const { api, seen } = await setup(() => ({ status: 200, body: closed }))

    await expect(api.close('e 1')).resolves.toMatchObject({ id: 'e1', state: 'closed' })

    expect(seen.map((r) => [r.method, r.url])).toEqual([['POST', '/api/v1/experiments/e%201/close']])
  })

  it('starts an experiment with a POST of its name and suggestion, and answers its id', async () => {
    const { api, seen } = await setup(() => ({ status: 201, body: { id: 'e-new' } }))

    await expect(api.open('Dialogue dash', 's 1')).resolves.toBe('e-new')

    expect(seen.map((r) => [r.method, r.url])).toEqual([['POST', '/api/v1/experiments']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ name: 'Dialogue dash', suggestionId: 's 1' })
  })

  it('rejects a refused start with the API detail, and an answer that is not an id', async () => {
    const refused = await setup(() => ({
      status: 404,
      body: { status: 404, code: 'not_found', detail: 'The hub has no suggestion s-1.' }
    }))
    const odd = await setup(() => ({ status: 201, body: {} }))

    await expect(refused.api.open('x', 's-1')).rejects.toThrow('The hub has no suggestion s-1.')
    await expect(odd.api.open('x', 's-1')).rejects.toThrow(
      'The hub server answered something this hub does not understand.'
    )
  })

  it("reads what the tests' record kept of a test as a recorded analysis", async () => {
    const record = {
      analysisId: 't1',
      status: null,
      documentKey: null,
      documentTitle: null,
      spans: [],
      suggestions: []
    }
    const { api, seen } = await setup(() => ({ status: 200, body: record }))

    await expect(api.testRecord('t1')).resolves.toEqual(record)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/experiments/tests/t1/record']])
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

  describe('the canvas', () => {
    /** A "Choose one" card the server answers. */
    const CARD = {
      id: 'c1',
      experimentId: 'e1',
      kind: 'choose_one',
      x: 10,
      y: 20,
      w: 230,
      h: 200,
      data: { question: 'Which prompt?', options: ['Today', 'Yesterday'] },
      choice: null,
      comment: null,
      createdAt: '2026-12-19T22:00:00.000Z',
      updatedAt: '2026-12-19T22:00:00.000Z'
    }

    it('reads the cards of an experiment by its id, encoded', async () => {
      const { api, seen } = await setup(() => ({ status: 200, body: { cards: [CARD] } }))

      await expect(api.canvas('e 1')).resolves.toEqual([CARD])

      expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/experiments/e%201/canvas']])
      expect(seen[0]?.authorization).toMatch(/^Bearer /)
    })

    it('sends the choice in a POST body to the card’s own path and answers the card', async () => {
      const chosen = { ...CARD, choice: 'Today' }
      const { api, seen } = await setup(() => ({ status: 200, body: chosen }))

      await expect(api.choose('c1', 'Today')).resolves.toEqual(chosen)

      expect(seen.map((r) => [r.method, r.url])).toEqual([['POST', '/api/v1/experiments/cards/c1/choice']])
      expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ choice: 'Today' })
    })

    it('sends the comment in a POST body to the card’s own path and answers the card', async () => {
      const commented = { ...CARD, comment: 'Why these two?' }
      const { api, seen } = await setup(() => ({ status: 200, body: commented }))

      await expect(api.comment('c 1', 'Why these two?')).resolves.toEqual(commented)

      expect(seen.map((r) => [r.method, r.url])).toEqual([
        ['POST', '/api/v1/experiments/cards/c%201/comment']
      ])
      expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ comment: 'Why these two?' })
    })

    it('rejects a card of a kind it does not know, and the refusal of a choice with its detail', async () => {
      const odd = await setup(() => ({ status: 200, body: { cards: [{ ...CARD, kind: 'pie' }] } }))
      const refused = await setup(() => ({
        status: 409,
        body: { status: 409, detail: '"x" is not one of the options of card c1.' }
      }))

      await expect(odd.api.canvas('e1')).rejects.toThrow(
        'The hub server answered something this hub does not understand.'
      )
      await expect(refused.api.choose('c1', 'x')).rejects.toThrow('"x" is not one of the options of card c1.')
    })
  })
})
