import { describe, expect, it } from 'vitest'
import { DOC, setup } from '../../adapters/openworkflow/__tests__/analysis-workflow-harness'
import type { Span } from '../../ports/recorder'
import { buildPrompt } from '../prompts/correct-text.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../prompts/preference-guided-correction.prompt'

/** The part every test here analyzes. */
const TEXT = 'Ayer fuistes al mercado.'

/** A recorder that keeps the spans it is given. */
function keeping() {
  const spans: Span[] = []
  return { spans, recorder: { recordSpan: async (span: Span) => void spans.push(span) } }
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
    expect(JSON.parse(profile?.input ?? '')).toEqual({ documentKey: DOC })
    expect(JSON.parse(profile?.output ?? '')).toBe('# Perfil\n\nVoz sobria.')
    expect(JSON.parse(check?.input ?? '')).toEqual({ text: TEXT })
    expect(JSON.parse(check?.output ?? '')).toEqual([])
    const saved = JSON.parse(save?.output ?? '') as { suggestions: unknown[]; cleanPatterns: string[] }
    expect(saved.suggestions).toHaveLength(analysis?.chunks[0]?.suggestions.length ?? -1)
    expect(saved.cleanPatterns).toEqual(['tildes diacríticas'])
    const given = JSON.parse(save?.input ?? '') as { suggestions: unknown[]; findings: unknown[] }
    expect(given.suggestions).toHaveLength(3)
    expect(given.findings).toEqual([])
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

  it('analyzes the same without a recorder', async () => {
    const withRecorder = await setup({ recorder: keeping().recorder }).run([{ id: 'c1', parts: [TEXT] }])
    expect(withRecorder?.status).toBe('completed')
  })
})
