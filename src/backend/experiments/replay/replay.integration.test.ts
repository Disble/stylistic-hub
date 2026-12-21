import { describe, expect, it } from 'vitest'
import { setup } from '../../adapters/openworkflow/__tests__/analysis-workflow-harness'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import type { Span, SuggestionRecord } from '../../ports/recorder'
import type { StaticFinding } from '../../ports/static-checker'
import { createReplay } from './replay'
import { INLINE } from './replay.constants'

/** The part every test here analyzes and replays. */
const TEXT = 'Ayer fuistes al mercado.'

/** The profile the document had on the day of the analysis. */
const RECORDED_PROFILE = '# Perfil\n\nVoz sobria.'

/** A recorder that keeps what it is given. */
function keeping() {
  const spans: Span[] = []
  const suggestions: SuggestionRecord[] = []
  const recorder = {
    recordSpan: async (span: Span) => void spans.push(span),
    recordSuggestions: async (rows: SuggestionRecord[]) => void suggestions.push(...rows),
    recordDecision: async () => {}
  }
  return { spans, suggestions, recorder }
}

/** A spelling finding on the last word of the part. */
const found: StaticFinding = {
  rule: 'LT',
  source: 'languagetool',
  category: 'ortografia',
  start: TEXT.indexOf('mercado'),
  end: TEXT.indexOf('mercado') + 'mercado'.length,
  text: 'mercado',
  replacements: ['Mercado'],
  message: 'm'
}

/** Static checks that report that finding. */
const staticChecks = {
  languageTool: { check: async () => [found] },
  echoes: { check: async () => [] },
  groups: async () => ({ spelling: true, styleHabits: false, overusedPhrases: false })
}

/** What the model answers on replay: one correction, and the finding passed on. */
const answer = {
  suggestions: [
    {
      type: 'track-change',
      context: TEXT,
      anchor: 'fuistes',
      suggestedText: 'fuiste',
      justification: 'Segunda persona sin -s.',
      category: 'gramatica',
      severity: 'high',
      kind: 'error'
    }
  ],
  cleanPatterns: [],
  conventions: [],
  passThrough: ['s1']
}

/** Runs a real analysis of the part and returns what it recorded, as the reader would answer it. */
async function recorded(instructions?: string): Promise<RecordedAnalysisDetail> {
  const { spans, recorder } = keeping()
  const { run } = setup({
    recorder,
    profile: RECORDED_PROFILE,
    staticChecks,
    ...(instructions && { instructions })
  })
  await run([{ id: 'c1', parts: [TEXT] }], 'ensayo-academico')
  return { analysisId: 'a1', documentKey: null, spans: spans as RecordedSpan[], suggestions: [] }
}

/** A replay over that record, with a model that keeps its calls and a record of its own. */
function replaying(detail: RecordedAnalysisDetail | undefined) {
  const calls: StructuredCallInput<unknown>[] = []
  const test = keeping()
  const llm = {
    structuredCall: async (input: StructuredCallInput<unknown>) => {
      calls.push(input)
      return input.schema.parse(answer)
    }
  } as LlmPort
  const replay = createReplay({
    reader: { analysis: async () => detail, span: async () => undefined },
    llm,
    recorder: test.recorder,
    current: { genre: () => 'general', instructions: async () => 'Instrucciones de hoy.' }
  })
  return { replay, calls, test }
}

describe('replay of a recorded part', () => {
  it('corrects the recorded text with the recorded profile, genre, findings and instructions', async () => {
    const { replay, calls, test } = replaying(await recorded('Prefiero frases cortas.'))

    const result = await replay.part({ testId: 't1', analysisId: 'a1', chunkId: 'c1', part: 0 })

    expect(calls.map((call) => call.step)).toEqual(['instructions', 'correction'])
    const correction = calls[1] as StructuredCallInput<unknown>
    expect(correction.prompt).toContain(TEXT)
    expect(correction.prompt).toContain('Voz sobria.')
    expect(correction.prompt).toContain('Prefiero frases cortas.')
    expect(correction.prompt).not.toContain('Instrucciones de hoy.')
    expect(correction.prompt).toContain('ensayo-academico')
    expect(correction.prompt).toContain('"s1"')
    expect(result.fromCurrent).toEqual([])
    expect(result.suggestions.map((s) => (s.type === 'track-change' ? s.suggestedText : null))).toEqual([
      'fuiste',
      'Mercado'
    ])
    // Everything it records goes under the test's id, into the record it was given.
    expect(calls.every((call) => call.trace?.analysisId === 't1')).toBe(true)
    expect(test.spans.map((span) => [span.analysisId, span.step])).toEqual([
      ['t1', 'load-profile'],
      ['t1', 'static-check'],
      ['t1', 'save']
    ])
    expect(test.suggestions.map((s) => [s.analysisId, s.origin])).toEqual([
      ['t1', 'model'],
      ['t1', 'static']
    ])
  })

  it('runs no preference pass when the analysis had no instructions, whatever they are today', async () => {
    const { replay, calls } = replaying(await recorded())

    const result = await replay.part({ testId: 't1', analysisId: 'a1', chunkId: 'c1', part: 0 })

    expect(calls.map((call) => call.step)).toEqual(['correction'])
    expect(result.fromCurrent).toEqual([])
  })

  it('applies a prompt edit to the pass it names, and refuses one whose text is not there', async () => {
    const { replay, calls } = replaying(await recorded())
    const request = { testId: 't1', analysisId: 'a1', chunkId: 'c1', part: 0 }

    await replay.part({ ...request, edits: [{ pass: 'correction', old: 'Voz sobria.', new: 'Voz seca.' }] })

    expect(calls[0]?.prompt).toContain('Voz seca.')
    expect(calls[0]?.prompt).not.toContain('Voz sobria.')
    await expect(
      replay.part({ ...request, edits: [{ pass: 'correction', old: 'texto que no existe', new: 'x' }] })
    ).rejects.toThrow('The edit for the correction pass matches nothing: "texto que no existe"')
  })

  it('takes the new text of an edit literally, replacement patterns included', async () => {
    const { replay, calls } = replaying(await recorded())

    await replay.part({
      testId: 't1',
      analysisId: 'a1',
      chunkId: 'c1',
      part: 0,
      edits: [{ pass: 'correction', old: 'Voz sobria.', new: 'Cuesta $& y $1.' }]
    })

    expect(calls[0]?.prompt).toContain('Cuesta $& y $1.')
  })

  it('refuses an edit for the instructions pass on a part that runs none, before any model call', async () => {
    const { replay, calls } = replaying(await recorded())

    await expect(
      replay.part({
        testId: 't1',
        analysisId: 'a1',
        chunkId: 'c1',
        part: 0,
        edits: [{ pass: 'instructions', old: 'x', new: 'y' }]
      })
    ).rejects.toThrow('Part 0 of chunk c1 runs no instructions pass, so an edit for it cannot apply.')
    expect(calls).toEqual([])
  })

  it('falls back to the current genre and instructions for a record that kept neither, and says so', async () => {
    const detail = await recorded()
    for (const span of detail.spans) {
      if (span.step === 'load-profile') span.input = JSON.stringify({ documentKey: 'd' })
      if (span.step === 'save') span.input = JSON.stringify({ suggestions: [], findings: [] })
    }
    const { replay, calls } = replaying(detail)

    const result = await replay.part({ testId: 't1', analysisId: 'a1', chunkId: 'c1', part: 0 })

    expect(result.fromCurrent).toEqual(['genre', 'instructions'])
    expect(calls.map((call) => call.step)).toEqual(['instructions', 'correction'])
    expect(calls[1]?.prompt).toContain('Instrucciones de hoy.')
  })

  it('starts no other workflow from a replayed part', async () => {
    await expect(INLINE.child('analysis', {}, 'child')).rejects.toThrow('A replayed part starts no workflow.')
  })

  it('refuses an analysis or a part the record does not hold', async () => {
    const request = { testId: 't1', analysisId: 'a1', chunkId: 'c1', part: 0 }

    await expect(replaying(undefined).replay.part(request)).rejects.toThrow('The record has no analysis a1.')
    await expect(replaying(await recorded()).replay.part({ ...request, part: 3 })).rejects.toThrow(
      'The record does not hold every step of part 3 of chunk c1, so it cannot be replayed.'
    )
  })
})
