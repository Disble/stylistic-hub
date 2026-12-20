import { describe, expect, it } from 'vitest'
import { PROBLEM } from './preview.experiments.constants'
import { experimentsPreview } from './preview.experiments'
import { startAnalysis } from './preview.experiments.helpers'

describe('the start scenes of the Experiments preview', () => {
  it('opens an experiment from a suggestion with the start fixture identity, and reads it back', async () => {
    const preview = experimentsPreview('started')

    const id = await preview.experiments.open('Dialogue dash after speech', PROBLEM.suggestionId)

    expect(await preview.experiments.get(id)).toMatchObject({
      id,
      name: 'Dialogue dash after speech',
      state: 'open',
      problem: {
        suggestionId: PROBLEM.suggestionId,
        analysisId: PROBLEM.analysisId,
        chunkId: PROBLEM.chunkId,
        part: PROBLEM.part
      },
      tests: []
    })
    expect((await preview.experiments.list()).map(({ id: listed }) => listed)).toEqual([id])
    expect(await preview.experiments.canvas(id)).toEqual([])
  })

  it('lends Datasets the recorded analysis with the steps and the context the suggestion screen renders', async () => {
    const preview = experimentsPreview('start-suggestion')

    const item = (await preview.analyses?.({}))?.items[0]
    expect(item).toMatchObject({ analysisId: PROBLEM.analysisId, parts: 2, suggestions: 1 })
    const detail = await preview.analysis(PROBLEM.analysisId)
    for (const part of [0, 1]) {
      const spans = detail?.spans.filter(({ part: own }) => own === part) ?? []
      expect(spans.map(({ step }) => step)).toEqual(['load-profile', 'static-check', 'correction', 'save'])
    }
    const correction = detail?.spans.find(({ step, part }) => step === 'correction' && part === PROBLEM.part)
    expect(correction).toMatchObject({
      kind: 'model',
      system: expect.any(String),
      input: PROBLEM.text,
      output: expect.stringContaining(PROBLEM.anchor)
    })
    const findings = detail?.spans.find(({ step, part }) => step === 'static-check' && part === PROBLEM.part)
    expect(findings?.output).toBe(JSON.stringify([{ text: 'subió para arriba', message: 'Redundancia.' }]))
    expect(detail?.suggestions[0]).toMatchObject({
      id: PROBLEM.suggestionId,
      spanId: correction?.id,
      part: PROBLEM.part,
      decision: 'reject'
    })
    expect(startAnalysis().suggestions[0]?.body).toMatchObject({
      context: PROBLEM.text,
      anchor: PROBLEM.anchor,
      suggestedText: PROBLEM.replacement
    })
  })
})
