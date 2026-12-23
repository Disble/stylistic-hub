import { vi } from 'vitest'
import type {
  CanvasCard,
  ExperimentDetail,
  ExperimentTest,
  ObservabilityAnalysisDetail
} from '../../../shared/bridge'
import { datasetsHub, recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'

/** A test of the invented experiment; `rest` changes what a state needs. */
export function testOf(id: string, rest: Partial<ExperimentTest> = {}): ExperimentTest {
  return {
    id,
    experimentId: 'e-1',
    analysisId: 'an-1',
    parts: [{ chunkId: 'c-1', part: 0 }],
    edits: [{ pass: 'correction', old: 'a', new: 'b' }],
    watchedSuggestionId: 's-2',
    expects: null,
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

/** A planned test of one recorded model step, named by its span id and a change to that step's text. */
export function spanTestOf(id: string, rest: Partial<ExperimentTest> = {}): ExperimentTest {
  return testOf(id, {
    analysisId: '',
    parts: [],
    spanId: 'span-feedback-1',
    edits: [
      { pass: 'feedback', old: 'Explain the original justification.', new: 'Explain the concrete issue.' }
    ],
    watchedSuggestionId: null,
    expects: 'The feedback stops rewriting the author’s sentences.',
    estimate: { cost: 0.02, tokens: 1300, requests: 1 },
    ...rest
  })
}

/** A finished test of one recorded model step: the answer the record kept and the answer sent again, with both models. */
export function spanDoneTest(id: string): ExperimentTest {
  return spanTestOf(id, {
    state: 'done',
    finishedAt: '2026-12-19T22:10:00.000Z',
    result: {
      cost: 0.02,
      tokens: 1200,
      requests: 1,
      parts: [],
      span: {
        spanId: 'span-feedback-1',
        step: 'feedback',
        before: {
          status: 'updated',
          decisionSummary: 'The author prefers the adverb removed.',
          profileMarkdown: '# Perfil\n- Prefiere frases sin adverbios.'
        },
        after: { status: 'ignored', decisionSummary: 'Sin cambios en el perfil.' },
        provenance: {
          recorded: {
            provider: 'anthropic',
            model: 'claude-sonnet-5-5',
            fastTier: false,
            promptVersion: 'a1b2c3d'
          },
          replay: {
            provider: 'openai',
            model: 'gpt-5-mini',
            fastTier: true,
            promptVersion: 'e5f6a7b'
          }
        }
      }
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
    question: null,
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
 * What the replay of a test recorded for part 1 of the invented analysis: the same text as the recorded part, a
 * correction that made one of the recorded suggestions again (not the watched one) and one the author never saw.
 */
export function replayRecord(testId: string): ObservabilityAnalysisDetail {
  const recorded = recordedDetail()
  const spans = recorded.spans
    .filter(({ part }) => part === 0)
    .map((span) => ({
      ...span,
      id: `${testId}-${span.id}`,
      analysisId: testId,
      ...(span.step === 'correction' && { promptVersion: 'e5f6a7b', outputTokens: 1700 })
    }))
  return {
    ...recorded,
    analysisId: testId,
    status: null,
    documentTitle: null,
    spans,
    suggestions: [
      { ...recorded.suggestions[0]!, id: `${testId}-1`, spanId: `${testId}-p0-fix`, decision: null },
      {
        ...recorded.suggestions[0]!,
        id: `${testId}-2`,
        spanId: `${testId}-p0-fix`,
        position: 1,
        decision: null,
        body: {
          type: 'track-change',
          context: 'The rain began before dawn.',
          anchor: 'began before dawn',
          suggestedText: 'began at dawn',
          justification: 'Shorter.'
        }
      }
    ]
  }
}

/**
 * A hub with the datasets record, these experiments and the cards on their canvases: each read, the start and the
 * choice and the comment are spies. Starting a planned test makes it `running`, and a choice or a comment is kept on its card, as the server does.
 */
export function experimentsHub(experiments: ExperimentDetail[], cards: CanvasCard[] = []) {
  /** The headline of the newest Conclusion card of an experiment. */
  const keptOf = (experimentId: string) => {
    const found = cards.findLast((card) => card.experimentId === experimentId && card.kind === 'conclusion')
    return found?.kind === 'conclusion' ? found.data.headline : undefined
  }
  datasetsHub()
  const stored = structuredClone(experiments)
  const waiting = (tests: ExperimentTest[]) => tests.filter(({ state }) => state === 'planned').length
  /** Opens an experiment from a suggestion as the hub does: a new experiment, its problem and no tests yet. */
  const open = vi.fn((name: string, suggestionId: string) => {
    stored.push({
      ...experimentOf([]),
      id: 'e-new',
      name,
      problem: { suggestionId, analysisId: 'an-1', chunkId: 'c-1', part: 0 },
      updatedAt: '2026-12-19T22:45:00.000Z'
    })
    return Promise.resolve('e-new')
  })
  const list = vi.fn(() =>
    Promise.resolve(
      stored.map(({ tests, ...experiment }) => ({
        ...experiment,
        kept: experiment.state === 'closed' ? (keptOf(experiment.id) ?? null) : null,
        testsRun: tests.length - waiting(tests),
        planned: waiting(tests),
        cost: tests.map(({ result }) => result?.cost ?? 0).reduce((a, b) => a + b, 0)
      }))
    )
  )
  const get = vi.fn((id: string) => {
    const found = stored.find((experiment) => experiment.id === id)
    if (!found) return Promise.reject(new Error(`No experiment ${id}.`))
    return Promise.resolve(structuredClone(found))
  })
  const startTest = vi.fn((testId: string) => {
    const test = stored.flatMap(({ tests }) => tests).find(({ id }) => id === testId)
    if (!test || test.state !== 'planned')
      return Promise.reject(new Error(`Test ${testId} was already run. Repeat it instead.`))
    test.state = 'running'
    return Promise.resolve(structuredClone(test))
  })
  const canvas = vi.fn((experimentId: string) =>
    Promise.resolve(structuredClone(cards.filter((card) => card.experimentId === experimentId)))
  )
  /** What the user did on a card, kept on it as the server keeps it. */
  const keep = (cardId: string, change: Partial<Pick<CanvasCard, 'choice' | 'comment'>>) => {
    const card = cards.find(({ id }) => id === cardId)
    if (!card) return Promise.reject(new Error(`No card ${cardId}.`))
    Object.assign(card, change)
    return Promise.resolve(structuredClone(card))
  }
  const choose = vi.fn((cardId: string, choice: string) => keep(cardId, { choice }))
  const comment = vi.fn((cardId: string, text: string) => keep(cardId, { comment: text }))
  const close = vi.fn((id: string) => {
    const found = stored.find((experiment) => experiment.id === id)
    if (!found) return Promise.reject(new Error(`No experiment ${id}.`))
    if (found.state === 'closed') return Promise.reject(new Error(`Experiment ${id} is already closed.`))
    found.state = 'closed'
    return Promise.resolve(structuredClone(found))
  })
  const testRecord = vi.fn((testId: string) => Promise.resolve(replayRecord(testId)))
  window.hub.experiments = { open, list, get, startTest, close, testRecord, canvas, choose, comment }
  return { open, list, get, startTest, close, testRecord, canvas, choose, comment, stored, cards }
}
