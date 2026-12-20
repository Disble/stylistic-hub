import type {
  CanvasCard,
  ExperimentDetail,
  ExperimentSummary,
  ExperimentTest,
  ObservabilityAnalysisDetail,
  ObservabilitySpan
} from '../../../../src/shared/bridge'
import { BUILT_HTML, EXPERIMENTS_SCENES, FIRST, PROBLEM } from './preview.experiments.constants'
import type { ExperimentsScene } from './preview.experiments.types'

/** The scene `exp=<scene>` names; none for a page that asks for none. */
export function sceneOf(name: string | null): ExperimentsScene | undefined {
  return EXPERIMENTS_SCENES.find((scene) => scene === name)
}

/** The experiments of a scene: the first one with the tests the scene says (all done and closed in the list), then the two others. */
export function experimentsOf(scene: ExperimentsScene): ExperimentDetail[] {
  const tests = testsOf(scene)
  const first: ExperimentDetail = {
    ...FIRST,
    state: scene === 'list' || scene === 'closed' ? 'closed' : 'open',
    tests
  }
  return [first, ...others()]
}

/** The list line of an experiment: what its tests add up to. */
export function summaryOf({ tests, ...experiment }: ExperimentDetail): ExperimentSummary {
  return {
    ...experiment,
    testsRun: tests.filter(({ state }) => state !== 'planned').length,
    planned: tests.filter(({ state }) => state === 'planned').length,
    cost: tests.reduce((total, { result }) => total + (result?.cost ?? 0), 0)
  }
}

/** A step of the invented analysis, with the text it received when it is the quick checks. */
function spanOf(step: string, part: number, text: string | null): ObservabilitySpan {
  return {
    id: `${step}-${part}`,
    kind: 'local',
    step,
    part,
    chunkId: PROBLEM.chunkId,
    analysisId: PROBLEM.analysisId,
    documentKey: 'doc-dash',
    startedAt: '2026-12-17T19:05:00.000Z',
    endedAt: '2026-12-17T19:05:01.000Z',
    firstTokenAt: null,
    provider: null,
    model: null,
    promptVersion: null,
    responseId: null,
    stopReason: null,
    error: null,
    system: null,
    input: text === null ? null : JSON.stringify({ text }),
    output: null,
    inputTokens: null,
    outputTokens: null,
    cacheReadTokens: null,
    cacheWriteTokens: null,
    reasoningTokens: null,
    cost: null,
    inputCost: null,
    outputCost: null,
    cacheReadCost: null,
    cacheWriteCost: null,
    fastTier: null
  }
}

/** The analysis the problem was found in: two parts, the second with the suggestion the author rejected. */
export function dashAnalysis(): ObservabilityAnalysisDetail {
  return {
    analysisId: PROBLEM.analysisId,
    status: 'completed',
    documentKey: 'doc-dash',
    documentTitle: PROBLEM.document,
    spans: [spanOf('static-check', 0, PROBLEM.first), spanOf('static-check', 1, PROBLEM.text)],
    suggestions: [
      {
        id: PROBLEM.suggestionId,
        spanId: null,
        chunkId: PROBLEM.chunkId,
        part: PROBLEM.part,
        position: 0,
        category: 'puntuacion',
        severity: 'low',
        case: null,
        origin: 'model',
        body: {
          type: 'track-change',
          context: PROBLEM.text,
          anchor: PROBLEM.anchor,
          suggestedText: PROBLEM.replacement,
          justification: 'The dash after speech opens lower case.'
        },
        decision: 'reject'
      }
    ]
  }
}

/** The test every scene is built from: it replays the part of the problem with one edit to the correction prompt. */
function testOf(id: string, rest: Partial<ExperimentTest> = {}): ExperimentTest {
  return {
    id,
    experimentId: FIRST.id,
    analysisId: PROBLEM.analysisId,
    parts: [{ chunkId: PROBLEM.chunkId, part: PROBLEM.part }],
    edits: [{ pass: 'correction', old: 'a', new: 'b' }],
    watchedSuggestionId: PROBLEM.suggestionId,
    state: 'planned',
    estimate: { cost: 0.1, tokens: 18_000, requests: 3 },
    result: null,
    error: null,
    createdAt: '2026-12-19T21:55:00',
    finishedAt: null,
    ...rest
  }
}

/** A finished test of the first experiment: the failing suggestion not made again and nothing accepted lost. */
function doneOf(id: string, cost: number): ExperimentTest {
  return testOf(id, {
    state: 'done',
    finishedAt: '2026-12-19T22:10:00',
    result: {
      cost,
      tokens: 17_400,
      requests: 3,
      parts: [
        {
          chunkId: PROBLEM.chunkId,
          part: PROBLEM.part,
          fromCurrent: [],
          comparison: {
            watched: { repeated: false, sameReplacement: false },
            accepted: 6,
            acceptedLost: 0,
            sameReplacement: 6,
            rejected: 3,
            rejectedBack: 0,
            totalBefore: 12,
            totalNow: 10,
            added: [{ anchor: 'muy enorme', suggestedText: 'enorme' }, { anchor: 'a ratos' }],
            label: null
          }
        }
      ]
    }
  })
}

/** A card of the first experiment's canvas at `x`, `y`, as the hub stores it. */
function cardOf(
  id: string,
  content: Pick<CanvasCard, 'kind' | 'data'>,
  x: number,
  y: number,
  rest: Partial<Pick<CanvasCard, 'w' | 'h' | 'choice' | 'comment'>> = {}
): CanvasCard {
  return {
    id,
    experimentId: FIRST.id,
    x,
    y,
    w: 290,
    h: 295,
    choice: null,
    comment: null,
    createdAt: '2026-12-19T22:00:00',
    updatedAt: '2026-12-19T22:40:00',
    ...rest,
    ...content
  } as CanvasCard
}

/**
 * The cards on the first experiment's canvas in a scene, as the agent would have placed them: the requirements, then
 * a row of plan, progress, result and text for each test, and the choice and the conclusion at the right. Every
 * number on them comes from the tests, so a scene with other tests shows other numbers.
 */
export function cardsOf(scene: ExperimentsScene): CanvasCard[] {
  if (scene === 'list' || scene === 'canvas-empty') return []
  const rows = testsOf(scene).map((test, row) => {
    const y = row * 340
    return [
      cardOf(`plan-${row}`, { kind: 'replay_plan', data: { testId: test.id } }, 330, y),
      cardOf(`progress-${row}`, { kind: 'progress', data: { testId: test.id } }, 650, y),
      cardOf(`result-${row}`, { kind: 'result', data: { testId: test.id } }, 970, y),
      cardOf(
        `text-${row}`,
        { kind: 'text_before_now', data: { testId: test.id, chunkId: PROBLEM.chunkId, part: PROBLEM.part } },
        1290,
        y
      )
    ]
  })
  return [
    cardOf(
      'requirements',
      {
        kind: 'requirements',
        data: {
          items: [
            { text: 'No lowercase after a dialogue dash that ends a sentence', met: true },
            { text: 'Do not lose accepted suggestions beyond normal' },
            { text: 'Stay under $0.15 per part' }
          ]
        }
      },
      0,
      0,
      { h: 250 }
    ),
    ...rows.flat(),
    cardOf('built', { kind: 'built', data: { title: 'Accepted lost', html: BUILT_HTML } }, 1620, 0, {
      h: 190
    }),
    cardOf(
      'choice',
      {
        kind: 'choose_one',
        data: {
          question: 'Which prompt do you keep?',
          options: ['Keep today’s prompt', 'Go back to yesterday’s']
        }
      },
      1620,
      210,
      { h: 230 }
    ),
    cardOf(
      'conclusion',
      {
        kind: 'conclusion',
        data: {
          headline: 'Kept: today’s correction prompt',
          text: 'The failure did not repeat and fewer accepted suggestions were lost.',
          testIds: testsOf(scene).map(({ id }) => id)
        }
      },
      1620,
      470,
      { h: 230 }
    )
  ]
}

/** The tests the first experiment holds in a scene; the mockup's two finished tests spent $0.18 together. */
function testsOf(scene: ExperimentsScene): ExperimentTest[] {
  const first = doneOf('t-1', 0.08)
  if (scene === 'planned') return [first, testOf('t-2')]
  if (scene === 'running') return [first, testOf('t-2', { state: 'running' })]
  if (scene === 'failed') {
    return [first, testOf('t-2', { state: 'failed', error: 'The model request failed: 429 rate limit.' })]
  }
  return [first, doneOf('t-2', 0.1)]
}

/** The two other experiments of the list, as the mockup shows them. */
function others(): ExperimentDetail[] {
  return [
    {
      id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a02',
      name: 'Whole chapter after the dash change',
      state: 'closed',
      problem: null,
      createdAt: '2026-12-18T20:00:00',
      updatedAt: '2026-12-19T23:10:00',
      tests: [doneOf('t-3', 0.55)].map((test) => ({
        ...test,
        experimentId: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a02'
      }))
    },
    {
      id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a03',
      name: 'Repeated words in Relato breve',
      state: 'open',
      problem: null,
      createdAt: '2026-12-19T09:00:00',
      updatedAt: '2026-12-19T12:00:00',
      tests: [doneOf('t-4', 0.12), doneOf('t-5', 0.14)].map((test) => ({
        ...test,
        experimentId: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a03'
      }))
    }
  ]
}
