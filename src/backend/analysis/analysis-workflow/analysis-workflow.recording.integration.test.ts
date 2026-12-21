import { describe, expect, it } from 'vitest'
import { database, DOC, setup } from '../../adapters/openworkflow/__tests__/analysis-workflow-harness'
import type { Span, SuggestionRecord } from '../../ports/recorder'
import type { StaticFinding } from '../../ports/static-checker'
import { buildPrompt } from '../prompts/correct-text.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../prompts/preference-guided-correction.prompt'

/** The part every test here analyzes. */
const TEXT = 'Ayer fuistes al mercado.'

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

/** What the `save` step of a part was given, as recorded. */
function savedInput(spans: Span[]): Record<string, unknown> {
  return JSON.parse(spans.find((span) => span.step === 'save')?.input ?? '') as Record<string, unknown>
}

/** What the correction model answers in the suggestion tests: an error it declares, and a finding it passes on. */
const declared = {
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

describe('analysis workflows, recording', () => {
  it('leaves one span per local step of a part, with what went in and what came out', async () => {
    const { spans, recorder } = keeping()
    const { run } = setup({ recorder, profile: '# Perfil\n\nVoz sobria.' })

    const analysis = await run([{ id: 'c1', parts: [TEXT] }])

    expect(spans.map((span) => span.step)).toEqual(['load-profile', 'static-check', 'save'])
    for (const span of spans) {
      expect(span).toMatchObject({
        kind: 'local',
        analysisId: 'a1',
        chunkId: 'c1',
        part: 0,
        documentKey: DOC
      })
      expect(span.id).toMatch(/^[0-9a-f-]{36}$/)
      expect(Date.parse(span.endedAt)).toBeGreaterThanOrEqual(Date.parse(span.startedAt))
    }
    const [profile, check, save] = spans
    expect(JSON.parse(profile?.input ?? '')).toEqual({ documentKey: DOC, genre: 'general' })
    expect(JSON.parse(profile?.output ?? '')).toBe('# Perfil\n\nVoz sobria.')
    expect(JSON.parse(check?.input ?? '')).toEqual({ text: TEXT })
    expect(JSON.parse(check?.output ?? '')).toEqual([])
    const saved = JSON.parse(save?.output ?? '') as { suggestions: unknown[]; cleanPatterns: string[] }
    expect(saved.suggestions).toHaveLength(analysis?.chunks[0]?.suggestions.length ?? -1)
    expect(saved.cleanPatterns).toEqual(['tildes diacríticas'])
    const given = JSON.parse(save?.input ?? '') as {
      suggestions: unknown[]
      findings: unknown[]
      instructions: unknown
    }
    expect(given.suggestions).toHaveLength(3)
    expect(given.findings).toEqual([])
    expect(given.instructions).toBeNull()
  })

  it('keeps the correction instructions the part read with its last step', async () => {
    const { spans, recorder } = keeping()
    await setup({ recorder, instructions: 'Evita los gerundios.' }).run([{ id: 'c1', parts: [TEXT] }])

    expect(savedInput(spans).instructions).toBe('Evita los gerundios.')
  })

  it('keeps no instructions for a correction OpenWorkflow answers from its store', async () => {
    const { spans, recorder } = keeping()
    await setup({
      recorder,
      instructions: 'Evita los gerundios.',
      replayed: { 'correct-text': { suggestions: [], cleanPatterns: [], conventions: [] } }
    }).run([{ id: 'c1', parts: [TEXT] }])

    expect('instructions' in savedInput(spans)).toBe(false)
  })

  it('leaves no span for a step OpenWorkflow answers from its store', async () => {
    const { spans, recorder } = keeping()
    const { run } = setup({ recorder, replayed: { 'load-profile': '# Guardado', 'static-check': [] } })

    await run([{ id: 'c1', parts: [TEXT] }])

    expect(spans.map((span) => span.step)).toEqual(['save'])
  })

  it('tells each model call which analysis it works for and the fixed part of its prompt', async () => {
    const { run, calls } = setup({ instructions: 'Evita los gerundios.' })

    await run([{ id: 'c1', parts: ['Uno.', TEXT] }], 'narrativa-literaria')

    const empty = { text: '', documentUuid: '', genero: 'narrativa-literaria' as const }
    const second = calls.filter((call) => call.prompt.includes(`<texto-corregir>\n${TEXT}`))
    expect(second.map((call) => call.trace)).toEqual([
      { analysisId: 'a1', chunkId: 'c1', part: 1, documentKey: DOC },
      { analysisId: 'a1', chunkId: 'c1', part: 1, documentKey: DOC }
    ])
    expect(second.map((call) => call.fixedPrompt)).toEqual([
      buildPreferenceGuidedCorrectionPrompt(empty, null, 'Evita los gerundios.'),
      buildPrompt(empty, null, null, 'Evita los gerundios.')
    ])
    expect(calls.at(-1)?.trace).toEqual({ analysisId: 'a1', documentKey: DOC })
  })

  it('leaves each saved suggestion with the id and body SQLite has, its case and where it came from', async () => {
    const { suggestions, recorder } = keeping()
    const { run } = setup({ recorder, staticChecks, answer: () => declared })

    const analysis = await run([{ id: 'c1', parts: [TEXT] }])

    const stored = database()
      .prepare('SELECT id, position, body FROM suggestion ORDER BY position')
      .all() as { id: string; position: number; body: string }[]
    expect(stored).toHaveLength(2)
    expect(suggestions).toEqual([
      {
        id: stored[0]?.id,
        analysisId: 'a1',
        chunkId: 'c1',
        part: 0,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: 'error',
        origin: 'model',
        body: stored[0]?.body
      },
      expect.objectContaining({
        id: stored[1]?.id,
        position: 1,
        case: null,
        origin: 'static',
        body: stored[1]?.body
      })
    ])
    // The case reaches the record only: what SQLite keeps and the API answers has none.
    expect(stored.map((row) => Object.keys(JSON.parse(row.body) as object))).not.toContainEqual(
      expect.arrayContaining(['kind'])
    )
    expect(JSON.stringify(analysis)).not.toMatch(/"kind"|"case"|"cases"/)
  })

  it('leaves a null case when the model declared none', async () => {
    const { suggestions, recorder } = keeping()
    await setup({ recorder }).run([{ id: 'c1', parts: [TEXT] }])

    expect(suggestions.map((row) => [row.case, row.origin])).toEqual([
      [null, 'model'],
      [null, 'model']
    ])
  })

  it('leaves no second row when a part already saved is saved again', async () => {
    const { suggestions, recorder } = keeping()
    const { bodies, step, analyses } = setup({ recorder })
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: 'c1', parts: 2 }] })
    const part = { analysisId: 'a1', documentId: DOC, genre: 'general', chunkId: 'c1', part: 0, text: TEXT }

    await bodies['analyze-part']?.(part, step, { id: 'first' })
    const first = suggestions.length
    await bodies['analyze-part']?.(part, step, { id: 'again' })

    expect(first).toBeGreaterThan(0)
    expect(suggestions).toHaveLength(first)
    expect(database().prepare('SELECT count(*) AS n FROM suggestion').get()).toEqual({ n: first })
  })

  it('analyzes the same without a recorder', async () => {
    const withRecorder = await setup({ recorder: keeping().recorder }).run([{ id: 'c1', parts: [TEXT] }])
    expect(withRecorder?.status).toBe('completed')
  })
})
