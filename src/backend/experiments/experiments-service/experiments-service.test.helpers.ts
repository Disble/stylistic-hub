import type { RecordedSpan } from '../../ports/observability-reader'

/** The two parts the recorded analysis has. */
export function texts(): string[] {
  return ['Ayer fuistes al mercado.', 'Otro texto.']
}

/** The suggestion the author accepted: the one every test is about. */
export function fuiste() {
  return {
    type: 'track-change',
    context: texts()[0],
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
