import type { WorkflowSuggestion } from '../../analysis/schemas'
import type { NewTest } from '../../ports/experiment-repository'
import type { RecordedSpan } from '../../ports/observability-reader'

/** The system text of a recorded step, as the record keeps it: what the adapter sent, submit instruction included. */
export function system(): string {
  return 'Eres el agente de perfiles.\n\nAnswer only by calling the submit tool.'
}

/** The prompt of a recorded step. */
export function prompt(): string {
  return '<perfil>Perfil actual</perfil>'
}

/** The two parts the recorded analysis has. */
export function texts(): string[] {
  return ['Ayer fuistes al mercado.', 'Otro texto.']
}

/** The suggestion the author accepted: the one every test is about. */
export function fuiste(): WorkflowSuggestion {
  return {
    type: 'track-change',
    context: texts()[0]!,
    anchor: 'fuistes',
    suggestedText: 'fuiste',
    justification: 'Segunda persona sin -s.',
    category: 'gramatica',
    severity: 'high'
  }
}

/** A suggestion the author rejected. */
export function mercado() {
  return {
    type: 'track-change',
    context: 'al mercado.',
    anchor: 'mercado',
    suggestedText: 'Mercado',
    justification: 'Mayúscula.',
    category: 'estilo',
    severity: 'low'
  }
}

/** One model request of a catalogued step, as the record answers it. */
export function recordedSpan(id: string, overrides: Partial<RecordedSpan> = {}): RecordedSpan {
  return {
    id,
    analysisId: 'a1',
    chunkId: null,
    part: null,
    documentKey: 'doc-1',
    step: 'profile-update',
    kind: 'model',
    startedAt: '2026-12-10T10:00:00.000Z',
    endedAt: '2026-12-10T10:00:04.000Z',
    firstTokenAt: null,
    provider: 'anthropic',
    model: 'claude-x',
    fastTier: false,
    promptVersion: 'v1',
    responseId: 'r1',
    stopReason: 'toolUse',
    error: null,
    inputTokens: 100,
    outputTokens: 20,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: null,
    cost: 0.5,
    inputCost: 0.2,
    outputCost: 0.3,
    cacheReadCost: 0,
    cacheWriteCost: 0,
    system: system(),
    input: prompt(),
    output: '{"profileMarkdown":"# Nuevo","changeSummary":"Añadido."}',
    images: false,
    ...overrides
  }
}

/** A planned test of an experiment: a part of the recorded analysis, no edits, unless `rest` says otherwise. */
export function newTest(rest: Partial<NewTest> = {}): NewTest {
  return {
    id: 't1',
    experimentId: 'e1',
    analysisId: 'a1',
    parts: [{ chunkId: 'c1', part: 0 }],
    edits: [],
    watchedSuggestionId: null,
    estimate: { cost: 0.1, tokens: 10, requests: 1 },
    ...rest
  }
}

/** A model request of the record, for the part it names. */
export function request(
  id: string,
  part: number | null,
  cost: number,
  input: number,
  output: number
): RecordedSpan {
  return {
    id,
    analysisId: 'a1',
    chunkId: 'c1',
    part,
    kind: 'model',
    step: 'correction',
    cost,
    inputTokens: input,
    outputTokens: output,
    cacheReadTokens: 5,
    cacheWriteTokens: 0
  } as unknown as RecordedSpan
}
