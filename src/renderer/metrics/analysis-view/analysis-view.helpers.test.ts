import { describe, expect, it } from 'vitest'
import { analysisDetail } from './analysis-view.fixtures'
import { headerLine, rowsOf, stepsOf, tilesOf, totalMs } from './analysis-view.helpers'

describe('stepsOf', () => {
  it('gives each step its offset from the first one, its duration and the suggestions it produced', () => {
    const steps = stepsOf(analysisDetail())
    expect(
      steps.map((step) => [step.title, step.offsetMs, step.durationMs, step.suggestions.length])
    ).toEqual([
      ['Load profile', 0, 300, 0],
      ['Static check', 300, 500, 0],
      ['Instructions', 1000, 18_000, 0],
      ['Correction', 19_000, 43_000, 3],
      ['Save', 62_000, 300, 5],
      ['Profile update', 124_000, 12_000, 0]
    ])
  })

  it('gives the correction only the suggestions the model wrote, and the save every one of its part, static findings included', () => {
    const steps = stepsOf(analysisDetail())
    expect(steps[3]!.suggestions.map((suggestion) => suggestion.id)).toEqual(['g1', 'g2', 'g3'])
    expect(steps[4]!.suggestions.map((suggestion) => [suggestion.id, suggestion.origin])).toEqual([
      ['g1', 'model'],
      ['g2', 'model'],
      ['g3', 'model'],
      ['g4', 'static'],
      ['g5', 'model']
    ])
  })

  it('gives the save the suggestions of its own part only', () => {
    const detail = analysisDetail()
    detail.spans[5] = { ...detail.spans[5]!, part: 1 }
    detail.suggestions[0] = { ...detail.suggestions[0]!, part: 1 }
    expect(stepsOf(detail)[4]!.suggestions.map((suggestion) => suggestion.id)).toEqual(['g1'])
  })

  it('joins the requests of one step, chunk and part into one step, in time order', () => {
    const correction = stepsOf(analysisDetail())[3]!
    expect(correction.spans.map((span) => span.id)).toEqual(['s4a', 's4'])
    expect(correction.span.id).toBe('s4')
  })

  it('keeps apart two steps of the same name in different parts', () => {
    const detail = analysisDetail()
    detail.spans[4] = { ...detail.spans[4]!, part: 1 }
    expect(stepsOf(detail).filter((step) => step.title === 'Correction')).toHaveLength(2)
  })

  it('counts the tokens and the cost of a model call over its requests, and leaves a local step without', () => {
    const steps = stepsOf(analysisDetail())
    expect(steps.map((step) => step.tokens)).toEqual([null, null, 14_200, 19_800, null, 6100])
    expect(steps.map((step) => step.cost)).toEqual([null, null, 0.04, 0.07, null, 0.02])
  })

  it('adds cache-write tokens to the count when the record has them', () => {
    const detail = analysisDetail()
    detail.spans[2]!.cacheWriteTokens = 100
    expect(stepsOf(detail)[2]!.tokens).toBe(14_300)
  })

  it('names a step the record did not name', () => {
    const detail = analysisDetail()
    detail.spans[0]!.step = null
    expect(stepsOf(detail)[0]!.title).toBe('No step')
  })
})

describe('rowsOf', () => {
  it('opens with the analysis, then a group for each part followed by its steps, then the steps with no part', () => {
    const rows = rowsOf(stepsOf(analysisDetail()))
    expect(rows.map((row) => [row.kind, row.name, row.depth])).toEqual([
      ['analysis', 'Analysis', 0],
      ['part', 'Part 1', 1],
      ['step', 'Load profile', 2],
      ['step', 'Static check', 2],
      ['step', 'Instructions', 2],
      ['step', 'Correction', 2],
      ['step', 'Save', 2],
      ['step', 'Profile update', 1]
    ])
  })

  it('totals a group over its steps and spans it from the first start to the last end', () => {
    const [analysis, part] = rowsOf(stepsOf(analysisDetail()))
    expect(analysis).toMatchObject({ offsetMs: 0, durationMs: 136_000, tokens: 40_100 })
    expect(analysis!.cost).toBeCloseTo(0.13)
    expect(part).toMatchObject({ offsetMs: 0, durationMs: 62_300, tokens: 34_000 })
    expect(part!.cost).toBeCloseTo(0.11)
  })

  it('has no figures for a group of steps that use no model', () => {
    const detail = analysisDetail()
    detail.spans = detail.spans.slice(0, 2)
    expect(rowsOf(stepsOf(detail))[1]).toMatchObject({ tokens: null, cost: null })
  })

  it('has only the analysis for an analysis with no steps', () => {
    expect(rowsOf([])).toHaveLength(0)
  })
})

describe('totalMs', () => {
  it('runs from the first step that started to the last one that ended', () => {
    expect(totalMs(analysisDetail().spans)).toBe(136_000)
  })

  it('is nothing for an analysis with no steps', () => {
    expect(totalMs([])).toBe(0)
  })
})

describe('headerLine', () => {
  it('counts one part in the singular', () => {
    expect(headerLine(analysisDetail())).toBe('Document 7f3a91c2 · 1 part · completed in 2 min 16 s')
  })

  it('counts no part when no step belongs to one', () => {
    const detail = analysisDetail()
    detail.spans = detail.spans.slice(6)
    expect(headerLine(detail)).toBe('Document 7f3a91c2 · 0 parts · completed in 12 s')
  })
})

describe('tilesOf', () => {
  it('adds up the model calls, tokens, cost and suggestions', () => {
    expect(tilesOf(analysisDetail())).toEqual([
      ['Model calls', '3'],
      ['Tokens', '40.1K'],
      ['Cost', '$0.13'],
      ['Suggestions', '5']
    ])
  })

  it('counts a call that recorded no figures as zero', () => {
    const detail = analysisDetail()
    detail.spans[6] = {
      ...detail.spans[6]!,
      inputTokens: null,
      outputTokens: null,
      cacheReadTokens: null,
      cost: null
    }
    expect(tilesOf(detail).slice(1, 3)).toEqual([
      ['Tokens', '34.0K'],
      ['Cost', '$0.11']
    ])
  })
})
