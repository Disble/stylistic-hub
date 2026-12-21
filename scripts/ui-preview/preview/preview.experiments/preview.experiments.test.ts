import { describe, expect, it } from 'vitest'
import {
  groupTitle,
  groupsOf,
  whereLine
} from '../../../../src/renderer/experiments/planned-tests/planned-tests.helpers'
import { PROBLEM, SYNONYMS } from './preview.experiments.constants'
import { experimentsPreview } from './preview.experiments'
import { startAnalysis } from './preview.experiments.helpers'

describe('the planned-changes scene of the Experiments preview (mockup 6d)', () => {
  it('opens on the experiment with its question and one planned test whose three changes the record places as drawn', async () => {
    const preview = experimentsPreview('planned-changes')

    const [first] = await preview.experiments.list()
    const detail = await preview.experiments.get(first!.id)
    const [test] = detail.tests
    const groups = groupsOf(test!, await preview.analysis(SYNONYMS.analysisId))

    expect(detail).toMatchObject({ name: 'Optional synonyms', question: SYNONYMS.question })
    expect(test).toMatchObject({
      state: 'planned',
      expects: SYNONYMS.expects,
      estimate: { cost: 0.13, requests: 6 }
    })
    expect(groups.map(groupTitle)).toEqual([
      'Step Correction · system text · prompt 12912dfc0bad',
      'Step Preferences pass · prompt a83f02c1e9d4'
    ])
    expect(groups.flatMap(({ changes }) => changes.map(whereLine))).toEqual([
      '· lines 13–15 of 82',
      '· lines 40–42 of 82',
      '· lines 6–8 of 30'
    ])
    expect(await preview.experiments.canvas(first!.id)).toEqual([])
  })
})

describe('the span scenes of the Experiments preview', () => {
  it('opens a span test with no parts and no cards', async () => {
    const preview = experimentsPreview('span-planned')

    const [first] = await preview.experiments.list()
    const detail = await preview.experiments.get(first!.id)
    const [test] = detail.tests

    expect(detail).toMatchObject({ state: 'open', tests: [expect.anything()] })
    expect(test).toMatchObject({ state: 'planned', parts: [] })
    expect(await preview.experiments.canvas(first!.id)).toEqual([])
  })

  it('closes an experiment whose span test is done, with no parts in its result', async () => {
    const preview = experimentsPreview('span-result')

    const [first] = await preview.experiments.list()
    const detail = await preview.experiments.get(first!.id)
    const [test] = detail.tests

    expect(detail.state).toBe('closed')
    expect(test).toMatchObject({ state: 'done', parts: [], result: { parts: [] } })
  })
})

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
