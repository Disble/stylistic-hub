import type {
  CanvasCard,
  ExperimentDetail,
  ExperimentSummary,
  ExperimentTest,
  ObservabilityAnalysisDetail,
  ObservabilityAnalysisItem,
  ObservabilitySpan
} from '../../../../src/shared/bridge'
import { SYSTEM_PROMPT } from '../preview.analysis/preview.analysis.constants'
import {
  BUILT_HTML,
  CLOSED_SCENES,
  EXPERIMENTS_SCENES,
  FIRST,
  PROBLEM,
  SPAN,
  START_SCENES
} from './preview.experiments.constants'
import { synonymsExperiment } from './preview.experiments.synonyms.helpers'
import type { ExperimentsScene } from './preview.experiments.types'

/** The scene `exp=<scene>` names; none for a page that asks for none. */
export function sceneOf(name: string | null): ExperimentsScene | undefined {
  return EXPERIMENTS_SCENES.find((scene) => scene === name)
}

/** The experiments of a scene: the first one with the tests the scene says (all done and closed in the list), then the two others. */
export function experimentsOf(scene: ExperimentsScene): ExperimentDetail[] {
  // The start scenes begin with an empty list: the experiment is opened from a dataset, in the hub.
  if (START_SCENES.includes(scene)) return []
  if (scene === 'planned-changes') return [synonymsExperiment(), ...others()]
  if (scene === 'span-planned' || scene === 'span-result')
    return [spanExperiment(scene === 'span-result'), ...others()]
  const tests = testsOf(scene)
  const first: ExperimentDetail = {
    ...FIRST,
    state: CLOSED_SCENES.includes(scene) ? 'closed' : 'open',
    tests
  }
  return [first, ...others()]
}

/** The list line of an experiment: what its tests add up to. */
export function summaryOf(
  { tests, ...experiment }: ExperimentDetail,
  cards: CanvasCard[] = []
): ExperimentSummary {
  const kept = cards.findLast((card) => card.experimentId === experiment.id && card.kind === 'conclusion')
  return {
    ...experiment,
    kept: experiment.state === 'closed' && kept?.kind === 'conclusion' ? kept.data.headline : null,
    testsRun: tests.filter(({ state }) => state !== 'planned').length,
    planned: tests.filter(({ state }) => state === 'planned').length,
    cost: tests.reduce((total, { result }) => total + (result?.cost ?? 0), 0)
  }
}

/** A step of the invented analysis, with the text it received when it is the quick checks. */
function spanOf(
  step: string,
  part: number,
  text: string | null,
  rest: Partial<ObservabilitySpan> = {}
): ObservabilitySpan {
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
    fastTier: null,
    ...rest
  }
}

/** The model request of the correction step of a part, with the version of the prompt it ran. */
function correctionOf(
  part: number,
  promptVersion: string,
  outputTokens: number,
  rest: Partial<ObservabilitySpan> = {}
): ObservabilitySpan {
  return spanOf('correction', part, null, {
    kind: 'model',
    provider: 'anthropic',
    model: 'claude-sonnet-5-5',
    promptVersion,
    stopReason: 'end_turn',
    inputTokens: 5200,
    outputTokens,
    cost: 0.03,
    ...rest
  })
}

/**
 * What the replay of a test recorded, under the test's id: the quick checks the test re-used from the analysis, the
 * correction it ran again with its new prompt, and the suggestions that came out of it, none decided.
 */
export function replayOf(testId: string): ObservabilityAnalysisDetail {
  const recorded = dashAnalysis()
  const suggestion = recorded.suggestions[0]!
  return {
    ...recorded,
    analysisId: testId,
    status: null,
    documentTitle: null,
    spans: recorded.spans.map((span) => ({
      ...span,
      id: `${testId}-${span.id}`,
      analysisId: testId,
      ...(span.step === 'correction' && { promptVersion: 'e5f6a7b' })
    })),
    suggestions: [
      {
        ...suggestion,
        id: `${testId}-1`,
        spanId: `${testId}-correction-1`,
        decision: null,
        body: {
          type: 'track-change',
          context: PROBLEM.text,
          anchor: 'muy enorme',
          suggestedText: 'enorme',
          justification: 'The adverb adds nothing before an absolute adjective.'
        }
      }
    ]
  }
}

/**
 * The recorded analysis the start scenes open in Datasets: the dash analysis with every step a replay needs on both
 * parts, so the dataset can be opened, and its suggestion tied to the correction step that produced it.
 */
export function startAnalysis(): ObservabilityAnalysisDetail {
  const findings = JSON.stringify([{ text: 'subió para arriba', message: 'Redundancia.' }])
  const answer = JSON.stringify({
    suggestions: [
      {
        type: 'track-change',
        context: PROBLEM.text,
        anchor: PROBLEM.anchor,
        suggestedText: PROBLEM.replacement,
        justification: 'The dash after speech opens lower case.',
        category: 'puntuacion',
        severity: 'low'
      }
    ],
    cleanPatterns: [],
    conventions: []
  })
  const steps = (part: number): ObservabilitySpan[] => {
    const text = part === PROBLEM.part ? PROBLEM.text : PROBLEM.first
    return [
      spanOf('load-profile', part, null, { input: '{}', output: '"# Profile"' }),
      spanOf('static-check', part, text, { output: findings }),
      correctionOf(part, 'a1b2c3d', 2100, {
        system: SYSTEM_PROMPT,
        input: text,
        output: answer,
        inputTokens: 9000,
        cacheReadTokens: 800,
        outputTokens: 2100,
        cost: 0.09
      }),
      spanOf('save', part, null, { input: '{}', output: '{}' })
    ]
  }
  const base = dashAnalysis()
  return {
    ...base,
    spans: [...steps(0), ...steps(1)],
    suggestions: base.suggestions.map((suggestion) => ({
      ...suggestion,
      spanId: `correction-${PROBLEM.part}`
    }))
  }
}

/** The one recorded analysis the Datasets list shows in a start scene. */
export function startItem(): ObservabilityAnalysisItem {
  return {
    analysisId: PROBLEM.analysisId,
    startedAt: '2026-12-17T19:05:00',
    status: 'completed',
    documentKey: 'doc-dash',
    documentTitle: PROBLEM.document,
    parts: 2,
    requests: 2,
    durationMs: 61_000,
    tokens: 18_000,
    cost: 0.06,
    suggestions: 1,
    accepted: 0,
    rejected: 1
  }
}

/** The analysis the problem was found in: two parts, the second with the suggestion the author rejected. */
export function dashAnalysis(): ObservabilityAnalysisDetail {
  return {
    analysisId: PROBLEM.analysisId,
    status: 'completed',
    documentKey: 'doc-dash',
    documentTitle: PROBLEM.document,
    spans: [
      spanOf('static-check', 0, PROBLEM.first),
      spanOf('static-check', 1, PROBLEM.text),
      correctionOf(0, 'a1b2c3d', 1900),
      correctionOf(1, 'a1b2c3d', 2100)
    ],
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
    expects: null,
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
            accepted: 18,
            acceptedLost: 4,
            sameReplacement: 10,
            rejected: 5,
            rejectedBack: 3,
            totalBefore: 23,
            totalNow: 19,
            added: [
              {
                context: 'Había un saco muy enorme, atado con una cuerda nueva.',
                anchor: 'muy enorme',
                suggestedText: 'enorme'
              },
              {
                context: 'A pesar de que nadie la esperaba, Irene entró sin llamar.',
                anchor: 'A pesar de que',
                suggestedText: 'Aunque'
              }
            ],
            label: 'normal'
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
    w: 288,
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
  if (
    scene === 'canvas-empty' ||
    scene === 'planned-changes' ||
    scene === 'span-planned' ||
    scene === 'span-result' ||
    START_SCENES.includes(scene)
  )
    return []
  const rows = testsOf(scene).map((test, row) => {
    const y = row * 388
    return [
      cardOf(`plan-${row}`, { kind: 'replay_plan', data: { testId: test.id } }, 305, y),
      cardOf(`progress-${row}`, { kind: 'progress', data: { testId: test.id } }, 612, y),
      cardOf(`result-${row}`, { kind: 'result', data: { testId: test.id } }, 920, y),
      cardOf(
        `text-${row}`,
        { kind: 'text_before_now', data: { testId: test.id, chunkId: PROBLEM.chunkId, part: PROBLEM.part } },
        1228,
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
            { text: 'Do not lose accepted suggestions beyond normal', met: true },
            { text: 'Stay under $0.15 per part', met: true }
          ]
        }
      },
      0,
      0,
      { w: 275, h: 250 }
    ),
    ...rows.flat(),
    cardOf('built', { kind: 'built', data: { title: 'Accepted lost', html: BUILT_HTML } }, 1560, -12, {
      h: 188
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
      1560,
      225,
      { h: 206 }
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
      1560,
      462,
      { h: 220 }
    )
  ]
}

/** The tests the first experiment holds in a scene; the mockup's two finished tests spent $0.18 together. */
function testsOf(scene: ExperimentsScene): ExperimentTest[] {
  if (scene === 'canvas-empty') return []
  const first = doneOf('t-1', 0.08)
  if (scene === 'result-all') return [wholeOf(first), doneOf('t-2', 0.1)]
  if (scene === 'planned') return [first, testOf('t-2')]
  if (scene === 'running') return [first, testOf('t-2', { state: 'running' })]
  if (scene === 'failed') {
    return [first, testOf('t-2', { state: 'failed', error: 'The model request failed: 429 rate limit.' })]
  }
  return [first, doneOf('t-2', 0.1)]
}

/** A finished test that replayed both parts of the analysis, the second one with a clearer worsening. */
function wholeOf(test: ExperimentTest): ExperimentTest {
  const [first] = test.result!.parts
  const second = {
    ...first!,
    chunkId: PROBLEM.chunkId,
    part: 0,
    comparison: { ...first!.comparison, accepted: 12, acceptedLost: 9, label: 'worse' as const }
  }
  return {
    ...test,
    parts: [
      { chunkId: PROBLEM.chunkId, part: 0 },
      { chunkId: PROBLEM.chunkId, part: PROBLEM.part }
    ],
    result: { ...test.result!, parts: [second, first!] }
  }
}

/** A planned test of one recorded feedback request. */
function spanTestOf(id: string, rest: Partial<ExperimentTest> = {}): ExperimentTest {
  return {
    id,
    experimentId: SPAN.id,
    analysisId: '',
    parts: [],
    spanId: SPAN.spanId,
    edits: [{ pass: SPAN.step, old: SPAN.edit.old, new: SPAN.edit.new }],
    watchedSuggestionId: null,
    expects: SPAN.expects,
    state: 'planned',
    estimate: SPAN.estimate,
    result: null,
    error: null,
    createdAt: '2026-12-20T10:20:00',
    finishedAt: null,
    ...rest
  }
}

/** A finished test of that request: both answers stored, with no verdict. */
function spanDoneOf(id: string): ExperimentTest {
  return spanTestOf(id, {
    state: 'done',
    finishedAt: '2026-12-20T10:30:00',
    result: {
      ...SPAN.estimate,
      parts: [],
      span: {
        spanId: SPAN.spanId,
        step: SPAN.step,
        before: SPAN.before,
        after: SPAN.after,
        provenance: SPAN.provenance
      }
    }
  })
}

/** The experiment of the span scenes: one planned or finished test of a recorded feedback request, with no cards. */
function spanExperiment(closed: boolean): ExperimentDetail {
  return {
    id: SPAN.id,
    name: SPAN.name,
    state: closed ? 'closed' : 'open',
    problem: null,
    question: null,
    createdAt: '2026-12-20T10:05:00',
    updatedAt: '2026-12-20T10:30:00',
    tests: [closed ? spanDoneOf('t-span') : spanTestOf('t-span')]
  }
}

/** The two other experiments of the list, as the mockup shows them. */
function others(): ExperimentDetail[] {
  return [
    {
      id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a02',
      name: 'Whole chapter after the dash change',
      state: 'closed',
      problem: null,
      question: null,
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
      question: null,
      createdAt: '2026-12-19T09:00:00',
      updatedAt: '2026-12-19T12:00:00',
      tests: [doneOf('t-4', 0.12), doneOf('t-5', 0.14)].map((test) => ({
        ...test,
        experimentId: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a03'
      }))
    }
  ]
}
