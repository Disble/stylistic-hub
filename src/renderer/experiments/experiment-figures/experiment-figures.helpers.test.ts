import { describe, expect, it } from 'vitest'
import type { ExperimentTest } from '../../../shared/bridge'
import { formatMoment } from '../../metrics/format'
import {
  conclusionOf,
  keptLine,
  outcomeOf,
  requirementsOf,
  spentOf,
  startedOf,
  summaryOf,
  testsOf
} from './experiment-figures.helpers'

/** A test in `state`, which spent `cost` when it is done. */
function test(state: ExperimentTest['state'], cost?: number): ExperimentTest {
  return {
    id: state,
    experimentId: 'e1',
    analysisId: 'a1',
    parts: [],
    edits: [],
    watchedSuggestionId: null,
    expects: null,
    state,
    estimate: { cost: 1, tokens: 1, requests: 1 },
    result: cost === undefined ? null : { cost, tokens: 1, requests: 1, parts: [] },
    error: null,
    createdAt: '2026-12-19T22:00:00.000Z',
    finishedAt: null
  }
}

describe('experiment figures', () => {
  it('says one test and several tests', () => {
    expect([testsOf(0), testsOf(1), testsOf(2)]).toEqual(['0 tests', '1 test', '2 tests'])
  })

  it('counts the tests started, never those still planned, and adds up only what finished tests spent', () => {
    const tests = [test('planned'), test('running'), test('done', 0.1), test('done', 0.25), test('failed')]

    expect(startedOf(tests)).toBe(4)
    expect(spentOf(tests)).toBeCloseTo(0.35)
    expect(spentOf([])).toBe(0)
  })

  it('sums them up in one line with the moment of the last change', () => {
    const updated = '2026-12-19T22:40:00.000Z'

    expect(summaryOf([test('done', 0.18), test('planned')], updated)).toBe(
      `1 test run · $0.18 · last change ${formatMoment(updated)}`
    )
  })
})

describe('conclusionOf, requirementsOf and keptLine', () => {
  const card = (kind: string, data: object) => ({ kind, data }) as never

  it('takes the newest card of the kind asked and nothing from a canvas that has none', () => {
    const cards = [
      card('conclusion', { headline: 'old' }),
      card('requirements', { items: [] }),
      card('conclusion', { headline: 'new' })
    ]

    expect(conclusionOf(cards)?.data.headline).toBe('new')
    expect(requirementsOf(cards)?.data.items).toEqual([])
    expect(conclusionOf([])).toBeUndefined()
    expect(conclusionOf(undefined)).toBeUndefined()
  })

  it('puts Kept: in front of a headline unless it already starts with it', () => {
    expect(keptLine('today’s prompt')).toBe('Kept: today’s prompt')
    expect(keptLine('Kept: today’s prompt')).toBe('Kept: today’s prompt')
    expect(keptLine('kept the old one')).toBe('kept the old one')
  })
})

describe('outcomeOf', () => {
  it('joins what was kept and why in one sentence, without doubling a full stop', () => {
    const conclusion = (headline: string) => ({ data: { headline, text: 'Why.' } }) as never

    expect(outcomeOf(conclusion('today’s prompt'))).toBe('Kept: today’s prompt. Why.')
    expect(outcomeOf(conclusion('Kept: today’s prompt.'))).toBe('Kept: today’s prompt. Why.')
  })
})
