import { vi } from 'vitest'
import type { CanvasCard, ExperimentDetail, ExperimentTest } from '../../../shared/bridge'
import { datasetsHub } from '../../datasets/recorded-parts/recorded-parts.fixtures'

/** A test of the invented experiment; `rest` changes what a state needs. */
export function testOf(id: string, rest: Partial<ExperimentTest> = {}): ExperimentTest {
  return {
    id,
    experimentId: 'e-1',
    analysisId: 'an-1',
    parts: [{ chunkId: 'c-1', part: 0 }],
    edits: [{ pass: 'correction', old: 'a', new: 'b' }],
    watchedSuggestionId: 's-2',
    state: 'planned',
    estimate: { cost: 0.4, tokens: 900, requests: 3 },
    result: null,
    error: null,
    createdAt: '2026-12-19T22:00:00.000Z',
    finishedAt: null,
    ...rest
  }
}

/** A finished test: nothing lost, the failing suggestion not made again, and what it spent. */
export function doneTest(id: string): ExperimentTest {
  return testOf(id, {
    state: 'done',
    finishedAt: '2026-12-19T22:10:00.000Z',
    result: {
      cost: 0.05,
      tokens: 400,
      requests: 2,
      parts: [
        {
          chunkId: 'c-1',
          part: 0,
          fromCurrent: ['instructions'],
          comparison: {
            watched: { repeated: false, sameReplacement: false },
            accepted: 3,
            acceptedLost: 1,
            sameReplacement: 2,
            rejected: 2,
            rejectedBack: 0,
            totalBefore: 5,
            totalNow: 4,
            added: [{}],
            label: 'normal'
          }
        }
      ]
    }
  })
}

/** The experiment the agent opened from the rejected suggestion of the invented analysis. */
export function experimentOf(
  tests: ExperimentTest[],
  rest: Partial<ExperimentDetail> = {}
): ExperimentDetail {
  return {
    id: 'e-1',
    name: 'Dialogue dash after speech',
    state: 'open',
    problem: { suggestionId: 's-2', analysisId: 'an-1', chunkId: 'c-1', part: 0 },
    createdAt: '2026-12-18T17:31:00.000Z',
    updatedAt: '2026-12-19T22:40:00.000Z',
    tests,
    ...rest
  }
}

/** A card of the invented experiment's canvas; `rest` changes where it is or what the user picked. */
export function cardOf(
  id: string,
  content: Pick<CanvasCard, 'kind' | 'data'>,
  rest: Partial<Pick<CanvasCard, 'x' | 'y' | 'w' | 'h' | 'choice' | 'comment'>> = {}
): CanvasCard {
  return {
    id,
    experimentId: 'e-1',
    x: 0,
    y: 0,
    w: 290,
    h: 200,
    choice: null,
    comment: null,
    createdAt: '2026-12-19T22:00:00.000Z',
    updatedAt: '2026-12-19T22:00:00.000Z',
    ...rest,
    ...content
  } as CanvasCard
}

/**
 * A hub with the datasets record, these experiments and the cards on their canvases: each read, the start and the
 * choice and the comment are spies. Starting a planned test makes it `running`, and a choice or a comment is kept on its card, as the server does.
 */
export function experimentsHub(experiments: ExperimentDetail[], cards: CanvasCard[] = []) {
  datasetsHub()
  const stored = structuredClone(experiments)
  const waiting = (tests: ExperimentTest[]) => tests.filter(({ state }) => state === 'planned').length
  const list = vi.fn(async () =>
    stored.map(({ tests, ...experiment }) => ({
      ...experiment,
      testsRun: tests.length - waiting(tests),
      planned: waiting(tests),
      cost: tests.map(({ result }) => result?.cost ?? 0).reduce((a, b) => a + b, 0)
    }))
  )
  const get = vi.fn(async (id: string) => {
    const found = stored.find((experiment) => experiment.id === id)
    if (!found) throw new Error(`No experiment ${id}.`)
    return structuredClone(found)
  })
  const startTest = vi.fn(async (testId: string) => {
    const test = stored.flatMap(({ tests }) => tests).find(({ id }) => id === testId)
    if (!test || test.state !== 'planned')
      throw new Error(`Test ${testId} was already run. Repeat it instead.`)
    test.state = 'running'
    return structuredClone(test)
  })
  const canvas = vi.fn(async (experimentId: string) =>
    structuredClone(cards.filter((card) => card.experimentId === experimentId))
  )
  /** What the user did on a card, kept on it as the server keeps it. */
  const keep = async (cardId: string, change: Partial<Pick<CanvasCard, 'choice' | 'comment'>>) => {
    const card = cards.find(({ id }) => id === cardId)
    if (!card) throw new Error(`No card ${cardId}.`)
    Object.assign(card, change)
    return structuredClone(card)
  }
  const choose = vi.fn((cardId: string, choice: string) => keep(cardId, { choice }))
  const comment = vi.fn((cardId: string, text: string) => keep(cardId, { comment: text }))
  window.hub.experiments = { list, get, startTest, canvas, choose, comment }
  return { list, get, startTest, canvas, choose, comment, stored, cards }
}
