import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { useApiV1 } from './__tests__/harness'

/** A suggestion's place, invented. */
const PROBLEM = { suggestionId: 's-1', analysisId: 'a-1', chunkId: 'c-1', part: 0 }

/** The estimate a plan stores. */
const ESTIMATE = { cost: 0.2, tokens: 900, requests: 3 }

/** The result of a finished test: one part, no loss, and what it spent. */
const RESULT = {
  cost: 0.05,
  tokens: 400,
  requests: 2,
  parts: [
    {
      chunkId: 'c-1',
      part: 0,
      fromCurrent: [] as ('genre' | 'instructions')[],
      comparison: {
        watched: { repeated: false, sameReplacement: false },
        accepted: 3,
        acceptedLost: 0,
        sameReplacement: 3,
        rejected: 1,
        rejectedBack: 0,
        totalBefore: 4,
        totalNow: 3,
        added: [],
        label: null
      }
    }
  ]
}

describe('API v1 experiments', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** One experiment with a planned test. */
  async function planned() {
    const context = await setup()
    const experiment = context.experimentRepository.create({
      id: randomUUID(),
      name: 'Dialogue dash',
      problem: PROBLEM
    })
    const test = context.experimentRepository.addTest({
      id: randomUUID(),
      experimentId: experiment.id,
      analysisId: 'a-1',
      parts: [{ chunkId: 'c-1', part: 0 }],
      edits: [],
      watchedSuggestionId: null,
      estimate: ESTIMATE
    })
    return { ...context, experiment, test }
  }

  describe('GET /experiments', () => {
    it('lists none before the agent opens one', async () => {
      const { send } = await setup()

      const response = await send('GET', '/experiments')

      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ experiments: [] })
    })

    it('lists each experiment with its tests started, those waiting and what the finished ones spent', async () => {
      const { send, experimentRepository, experiment, test } = await planned()
      const second = experimentRepository.addTest({ ...test, id: randomUUID() })
      const third = experimentRepository.addTest({ ...test, id: randomUUID() })
      experimentRepository.start(second.id)
      experimentRepository.finish(second.id, RESULT)
      experimentRepository.start(third.id)
      experimentRepository.fail(third.id, 'The model refused.')

      const body = (await (await send('GET', '/experiments')).json()) as {
        experiments: Record<string, unknown>[]
      }

      expect(body.experiments).toHaveLength(1)
      expect(body.experiments[0]).toMatchObject({
        id: experiment.id,
        name: 'Dialogue dash',
        state: 'open',
        problem: PROBLEM,
        testsRun: 2,
        planned: 1,
        cost: RESULT.cost
      })
      expect(body.experiments[0]).not.toHaveProperty('tests')
    })
  })

  describe('GET /experiments/{experimentId}', () => {
    it('answers the experiment with its tests, a planned one with its estimate', async () => {
      const { send, experiment, test } = await planned()

      const response = await send('GET', `/experiments/${experiment.id}`)

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        id: experiment.id,
        tests: [{ id: test.id, state: 'planned', estimate: ESTIMATE, result: null, error: null }]
      })
    })

    it('answers 404 for an experiment that is not there', async () => {
      const { send } = await setup()

      const response = await send('GET', `/experiments/${randomUUID()}`)

      expect(response.status).toBe(404)
    })
  })

  describe('POST /experiments/{experimentId}/close', () => {
    it('closes the experiment and answers it closed, with its tests', async () => {
      const { send, experiment, test } = await planned()

      const response = await send('POST', `/experiments/${experiment.id}/close`)

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        id: experiment.id,
        state: 'closed',
        tests: [{ id: test.id }]
      })
      const read = await send('GET', `/experiments/${experiment.id}`)
      expect(await read.json()).toMatchObject({ state: 'closed' })
    })

    it('answers 409 the second time, 404 for an experiment that is not there and 400 for one that is not an id', async () => {
      const { send, experiment } = await planned()
      await send('POST', `/experiments/${experiment.id}/close`)

      const twice = await send('POST', `/experiments/${experiment.id}/close`)
      const missing = await send('POST', `/experiments/${randomUUID()}/close`)
      const odd = await send('POST', '/experiments/not-an-id/close')

      expect([twice.status, missing.status, odd.status]).toEqual([409, 404, 400])
      expect(await twice.json()).toMatchObject({ code: 'conflict' })
    })

    it('leaves a closed experiment readable, with its canvas, and its tests startable as before', async () => {
      const { send, experiment, test } = await planned()
      await send('POST', `/experiments/${experiment.id}/close`)

      const canvas = await send('GET', `/experiments/${experiment.id}/canvas`)
      const start = await send('POST', `/experiments/tests/${test.id}/start`)

      expect(canvas.status).toBe(200)
      expect(start.status).toBe(200)
    })

    it('lists what a closed experiment kept: the headline of its newest Conclusion card, and nothing while open', async () => {
      const { send, canvas, experiment, test } = await planned()
      const place = (headline: string) =>
        canvas.place({
          experimentId: experiment.id,
          content: { kind: 'conclusion', data: { headline, text: 'Why.', testIds: [test.id] } }
        })
      await place('Kept: the old prompt')
      await place('Kept: today’s prompt')
      const listed = async () =>
        ((await (await send('GET', '/experiments')).json()) as { experiments: { kept: string | null }[] })
          .experiments[0]!.kept

      expect(await listed()).toBeNull()
      await send('POST', `/experiments/${experiment.id}/close`)
      expect(await listed()).toBe('Kept: today’s prompt')
    })
  })

  describe('GET /experiments/tests/{testId}/record', () => {
    it("answers the test's record in the shape of a recorded analysis: empty before it runs", async () => {
      const { send, test } = await planned()

      const response = await send('GET', `/experiments/tests/${test.id}/record`)

      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({
        analysisId: test.id,
        status: null,
        documentKey: null,
        documentTitle: null,
        spans: [],
        suggestions: []
      })
    })

    it('answers 404 for a test that is not there', async () => {
      const { send } = await setup()

      expect((await send('GET', `/experiments/tests/${randomUUID()}/record`)).status).toBe(404)
    })
  })

  describe('POST /experiments/tests/{testId}/start', () => {
    it('starts a planned test and answers it running, at once', async () => {
      const { send, test } = await planned()

      const response = await send('POST', `/experiments/tests/${test.id}/start`)

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ id: test.id, state: 'running', estimate: ESTIMATE })
    })

    it('leaves the test to end by itself, here failed because the record has no such analysis', async () => {
      const { send, experiment, test } = await planned()
      await send('POST', `/experiments/tests/${test.id}/start`)

      let state = 'running'
      for (let i = 0; i < 100 && state === 'running'; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20))
        const read = (await (await send('GET', `/experiments/${experiment.id}`)).json()) as {
          tests: { state: string; error: string | null }[]
        }
        state = read.tests[0]!.state
      }

      expect(state).toBe('failed')
    })

    it('answers 409 for a test that already started, and does not start it again', async () => {
      const { send, test } = await planned()
      await send('POST', `/experiments/tests/${test.id}/start`)

      const response = await send('POST', `/experiments/tests/${test.id}/start`)

      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({ code: 'conflict' })
    })

    it('answers 404 for a test that is not there', async () => {
      const { send } = await setup()

      const response = await send('POST', `/experiments/tests/${randomUUID()}/start`)

      expect(response.status).toBe(404)
    })

    it('answers 400 for a test id that is not an id', async () => {
      const { send } = await setup()

      const response = await send('POST', '/experiments/tests/not-an-id/start')

      expect(response.status).toBe(400)
    })
  })

  describe('the canvas', () => {
    /** An experiment with a "Choose one" card on its canvas. */
    async function withChoice() {
      const context = await planned()
      const card = await context.canvas.place({
        experimentId: context.experiment.id,
        content: { kind: 'choose_one', data: { question: 'Which prompt?', options: ['Today', 'Yesterday'] } }
      })
      return { ...context, card }
    }

    it('answers the cards of an experiment with their data, place and choice', async () => {
      const { send, experiment, card } = await withChoice()

      const response = await send('GET', `/experiments/${experiment.id}/canvas`)

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        cards: [
          {
            id: card.id,
            kind: 'choose_one',
            data: { question: 'Which prompt?', options: ['Today', 'Yesterday'] },
            choice: null,
            x: card.x,
            w: card.w
          }
        ]
      })
    })

    it('answers an empty canvas for an experiment with no cards, and 404 for one that is not there', async () => {
      const { send, experiment } = await planned()

      const empty = await send('GET', `/experiments/${experiment.id}/canvas`)
      const missing = await send('GET', `/experiments/${randomUUID()}/canvas`)

      expect(await empty.json()).toEqual({ cards: [] })
      expect(missing.status).toBe(404)
    })

    it('stores the choice the user makes, which the next read of the canvas shows', async () => {
      const { send, experiment, card } = await withChoice()

      const response = await send('POST', `/experiments/cards/${card.id}/choice`, { choice: 'Yesterday' })

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ id: card.id, choice: 'Yesterday' })
      const read = (await (await send('GET', `/experiments/${experiment.id}/canvas`)).json()) as {
        cards: { choice: string }[]
      }
      expect(read.cards[0]?.choice).toBe('Yesterday')
    })

    it('answers 409 for a choice that is not an option, and 404 for a card that is not there', async () => {
      const { send, card } = await withChoice()

      const wrong = await send('POST', `/experiments/cards/${card.id}/choice`, { choice: 'Tomorrow' })
      const missing = await send('POST', `/experiments/cards/${randomUUID()}/choice`, { choice: 'Today' })

      expect(wrong.status).toBe(409)
      expect(await wrong.json()).toMatchObject({ code: 'conflict' })
      expect(missing.status).toBe(404)
    })

    it('stores the comment the user writes on a card of any kind, the last one replacing the one before', async () => {
      const { send, experiment, card } = await withChoice()

      const first = await send('POST', `/experiments/cards/${card.id}/comment`, { comment: 'Why these two?' })
      const second = await send('POST', `/experiments/cards/${card.id}/comment`, { comment: 'Add a third' })

      expect(first.status).toBe(200)
      expect(await second.json()).toMatchObject({ id: card.id, comment: 'Add a third', choice: null })
      const read = (await (await send('GET', `/experiments/${experiment.id}/canvas`)).json()) as {
        cards: { comment: string }[]
      }
      expect(read.cards.map(({ comment }) => comment)).toEqual(['Add a third'])
    })

    it('answers 404 for a comment on a card that is not there, and 400 for an empty or oversized one', async () => {
      const { send, card } = await withChoice()

      const missing = await send('POST', `/experiments/cards/${randomUUID()}/comment`, { comment: 'Hi' })
      const empty = await send('POST', `/experiments/cards/${card.id}/comment`, { comment: '' })
      const none = await send('POST', `/experiments/cards/${card.id}/comment`, {})
      const long = await send('POST', `/experiments/cards/${card.id}/comment`, { comment: 'x'.repeat(2001) })

      expect([missing.status, empty.status, none.status, long.status]).toEqual([404, 400, 400, 400])
    })

    it('answers 400 for a body with no choice', async () => {
      const { send, card } = await withChoice()

      const response = await send('POST', `/experiments/cards/${card.id}/choice`, {})

      expect(response.status).toBe(400)
    })
  })
})
