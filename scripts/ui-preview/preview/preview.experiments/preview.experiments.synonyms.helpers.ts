import type {
  ExperimentDetail,
  ObservabilityAnalysisDetail,
  ObservabilityDetailSuggestion,
  ObservabilitySpan
} from '../../../../src/shared/bridge'
import { SYNONYM_LINES, SYNONYMS } from './preview.experiments.constants'

/** A recorded text of `count` lines: the lines given, and an invented rule on every other one. */
export function promptOf(count: number, lines: Record<number, string>): string {
  return Array.from(
    { length: count },
    (_, index) => lines[index + 1] ?? `Regla ${index + 1} del corrector.`
  ).join('\n')
}

/** A step of the synonyms analysis in `part`: a local one unless `rest` makes it a model request. */
export function stepOf(
  id: string,
  step: string,
  part: number,
  rest: Partial<ObservabilitySpan> = {}
): ObservabilitySpan {
  return {
    id,
    kind: 'local',
    step,
    part,
    chunkId: SYNONYMS.chunkId,
    analysisId: SYNONYMS.analysisId,
    documentKey: 'doc-syn',
    startedAt: `2026-12-19T18:0${part}:00.000Z`,
    endedAt: `2026-12-19T18:0${part}:30.000Z`,
    firstTokenAt: null,
    provider: null,
    model: null,
    promptVersion: null,
    responseId: null,
    stopReason: null,
    error: null,
    system: null,
    input: null,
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

/** A model request of the third part: the instructions or the correction, with its recorded prompt and version. */
export function requestOf(step: string, version: string, system: string, input: string): ObservabilitySpan {
  return stepOf(`${step}-${SYNONYMS.part}`, step, SYNONYMS.part, {
    kind: 'model',
    provider: 'anthropic',
    model: 'claude-sonnet-5-5',
    promptVersion: version,
    system,
    input,
    output: '{"suggestions":[]}',
    inputTokens: 3000,
    outputTokens: 400,
    cost: 0.02
  })
}

/** A suggestion of the third part, made by its correction. */
export function suggestionOf(
  id: string,
  position: number,
  [anchor, replacement, why]: [string, string, string],
  decision: ObservabilityDetailSuggestion['decision']
): ObservabilityDetailSuggestion {
  const sentence = SYNONYMS.text.split('. ').find((entry) => entry.includes(anchor)) ?? SYNONYMS.text
  return {
    id,
    spanId: `correction-${SYNONYMS.part}`,
    chunkId: SYNONYMS.chunkId,
    part: SYNONYMS.part,
    position,
    category: 'léxico',
    severity: 'low',
    case: null,
    origin: 'model',
    body: { type: 'track-change', context: sentence, anchor, suggestedText: replacement, justification: why },
    decision
  }
}

/**
 * The recorded analysis of mockup 6d: three parts, the third with the correction's system text of 82 lines and the
 * instructions' prompt of 30 the planned test changes, and its three suggestions, two rejected synonyms and one
 * accepted correction.
 */
export function synonymsAnalysis(): ObservabilityAnalysisDetail {
  const quick = (part: number, text: string) =>
    stepOf(`static-check-${part}`, 'static-check', part, { input: JSON.stringify({ text }), output: '[]' })
  return {
    analysisId: SYNONYMS.analysisId,
    status: 'completed',
    documentKey: 'doc-syn',
    documentTitle: SYNONYMS.document,
    spans: [
      quick(0, 'Amanecía sobre el valle.'),
      quick(1, 'El camino bajaba entre olivos.'),
      stepOf('load-profile-2', 'load-profile', 2, { input: '{}', output: '"# Perfil"' }),
      quick(2, SYNONYMS.text),
      requestOf(
        'instructions',
        SYNONYMS.instructionsVersion,
        'Aplica las preferencias del autor.',
        promptOf(30, SYNONYM_LINES.instructions)
      ),
      requestOf(
        'correction',
        SYNONYMS.correctionVersion,
        promptOf(82, SYNONYM_LINES.correction),
        SYNONYMS.text
      ),
      stepOf('save-2', 'save', 2, { input: '{}', output: '{}' })
    ],
    suggestions: [
      suggestionOf(
        's-7c1e',
        0,
        ['portón', 'pórtico', '«Pórtico» es más preciso para una entrada con columnas.'],
        'reject'
      ),
      suggestionOf('s-7c1f', 1, ['pozo', 'aljibe', '«Aljibe» nombra mejor el depósito de agua.'], 'reject'),
      suggestionOf(
        's-7c20',
        2,
        ['recibirle', 'recibirlo', 'Con un antecedente masculino de cosa o persona, «lo».'],
        'accept'
      )
    ]
  }
}

/** The experiment of mockup 6d: its question, the rejected synonym it starts from and one test planned with three changes. */
export function synonymsExperiment(): ExperimentDetail {
  return {
    id: SYNONYMS.id,
    name: SYNONYMS.name,
    state: 'open',
    question: SYNONYMS.question,
    problem: {
      suggestionId: 's-7c1e',
      analysisId: SYNONYMS.analysisId,
      chunkId: SYNONYMS.chunkId,
      part: SYNONYMS.part
    },
    createdAt: '2026-12-20T10:05:00',
    updatedAt: '2026-12-20T10:20:00',
    tests: [
      {
        id: 't-syn',
        experimentId: SYNONYMS.id,
        analysisId: SYNONYMS.analysisId,
        parts: [{ chunkId: SYNONYMS.chunkId, part: SYNONYMS.part }],
        edits: [
          {
            pass: 'correction',
            old: SYNONYM_LINES.correction[14]!,
            new: 'Propón una corrección léxica solo si resuelve un problema concreto de uso o precisión; no sugieras un sinónimo meramente opcional.'
          },
          {
            pass: 'correction',
            old: SYNONYM_LINES.correction[40]!,
            new: `${SYNONYM_LINES.correction[40]}\nUn sinónimo sin error de uso no es una corrección léxica.`
          },
          {
            pass: 'instructions',
            old: SYNONYM_LINES.instructions[7]!,
            new: 'Señala solo las palabras repetidas en la misma frase.'
          }
        ],
        watchedSuggestionId: 's-7c1e',
        expects: SYNONYMS.expects,
        state: 'planned',
        estimate: { cost: 0.13, tokens: 21_000, requests: 6 },
        result: null,
        error: null,
        createdAt: '2026-12-20T10:20:00',
        finishedAt: null
      }
    ]
  }
}
