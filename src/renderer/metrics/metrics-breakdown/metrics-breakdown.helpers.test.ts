import { describe, expect, it } from 'vitest'
import type { ObservabilityBreakdownRow } from '../../../shared/bridge'
import { DIMENSIONS } from './metrics-breakdown.constants'
import { buildLines, defaultSort, footnote, rowFilter, rowName, sortLines } from './metrics-breakdown.helpers'

/** A row of a breakdown with `figures` over a period before whose figures are `previous`. */
function row(
  key: string | null,
  figures: Partial<ObservabilityBreakdownRow> = {},
  previous: ObservabilityBreakdownRow['previous'] = null
): ObservabilityBreakdownRow {
  return {
    key,
    title: null,
    firstSeen: null,
    lastSeen: null,
    step: null,
    requests: 0,
    tokens: 0,
    cost: 0,
    suggestions: 0,
    accepted: 0,
    rejected: 0,
    previous,
    ...figures
  }
}

describe('rowName', () => {
  it('writes step keys as words and the cases in English', () => {
    expect(rowName('step', 'preference-pass')).toBe('Preference pass')
    expect(rowName('case', 'mejora')).toBe('Improvement')
    expect(rowName('case', 'variante')).toBe('Variant')
    expect(rowName('case', 'error')).toBe('Error')
  })

  it('keeps a category and a severity as stored', () => {
    expect(rowName('category', 'gramatica')).toBe('gramatica')
    expect(rowName('severity', 'high')).toBe('high')
    expect(rowName('category', null)).toBe('No category')
    expect(rowName('severity', null)).toBe('No severity')
  })

  it('shows a document by the start of its key and keeps model and prompt version as stored', () => {
    expect(rowName('document', '7f3a91c2d0e5b4a6')).toBe('Document 7f3a91c2')
    expect(rowName('model', 'claude-sonnet-5-5')).toBe('claude-sonnet-5-5')
    expect(rowName('promptVersion', 'a41c9e2')).toBe('a41c9e2')
  })

  it('shows a document by its title when the hub has one', () => {
    expect(rowName('document', '7f3a91c2d0e5b4a6', 'Chapter notes')).toBe('Chapter notes')
    expect(rowName('document', '7f3a91c2d0e5b4a6', null)).toBe('Document 7f3a91c2')
  })

  it('names a prompt version by its step and its hash', () => {
    expect(rowName('promptVersion', 'a41c9e2', null, 'preference-pass')).toBe('preference-pass · a41c9e2')
    expect(rowName('promptVersion', 'a41c9e2', null, null)).toBe('a41c9e2')
  })

  it('names the rows that have no value', () => {
    expect(rowName('model', null)).toBe('No model')
    expect(rowName('promptVersion', null)).toBe('No prompt version')
  })
})

describe('buildLines', () => {
  const previous = {
    requests: 100,
    tokens: 1_000_000,
    cost: 10,
    suggestions: 100,
    accepted: 60,
    rejected: 20
  }
  const current = row(
    'correction',
    { requests: 109, tokens: 1_100_000, cost: 9.4, suggestions: 120, accepted: 84, rejected: 16 },
    previous
  )

  it('writes each figure and how it moved against the period before', () => {
    const [line] = buildLines('step', [current], {})
    expect(line).toMatchObject({
      name: 'Correction',
      calls: { value: '109', change: '+9%' },
      tokens: { value: '1.1M', change: '+10%' },
      cost: { value: '$9.40', change: '-6%' },
      suggestions: { value: '120', change: '' },
      accepted: { value: '84%', change: '+9 pts' }
    })
  })

  it('writes no change when the period has no bounds', () => {
    const [line] = buildLines(
      'step',
      [row('correction', { requests: 5, suggestions: 3, accepted: 1, rejected: 1 })],
      {}
    )
    expect(line?.calls).toEqual({ value: '5', change: '' })
    expect(line?.accepted).toEqual({ value: '50%', change: '' })
  })

  it('says New for what had nothing in the period before', () => {
    const zero = { requests: 0, tokens: 0, cost: 0, suggestions: 0, accepted: 0, rejected: 0 }
    const [line] = buildLines(
      'model',
      [row('m', { requests: 3, tokens: 900, cost: 1, suggestions: 2, accepted: 1, rejected: 1 }, zero)],
      {}
    )
    expect(line?.calls.change).toBe('New')
    expect(line?.cost.change).toBe('New')
    expect(line?.accepted.change).toBe('New')
  })

  it('writes a dash where a row has nothing: no model calls for a case, no suggestions for a step', () => {
    const [byCase, noSuggestions] = [
      buildLines('case', [row('error', { suggestions: 312, accepted: 278, rejected: 34 })], {})[0],
      buildLines('step', [row('feedback', { requests: 48, tokens: 358_000, cost: 0.86 })], {})[0]
    ]
    expect(byCase).toMatchObject({ calls: { value: '–' }, tokens: { value: '–' }, cost: { value: '–' } })
    expect(byCase?.accepted.value).toBe('89%')
    // Suggestions nobody has decided yet leave the share with nothing to divide.
    expect(buildLines('step', [row('s', { requests: 1, suggestions: 4 })], {})[0]?.accepted.value).toBe('–')
    expect(noSuggestions).toMatchObject({
      suggestions: { value: '–' },
      accepted: { value: '–' },
      calls: { value: '48' }
    })
  })
})

describe('notes under a name', () => {
  it('says no model under a step that made no model call', () => {
    const [line] = buildLines('step', [row('static-check')], {})
    expect(line?.note).toBe('no model')
    expect(buildLines('step', [row('correction', { requests: 3 })], {})[0]?.note).toBe('')
  })

  describe('under a prompt version', () => {
    const period = { from: '2026-11-19T00:00:00.000Z', to: '2026-12-19T00:00:00.000Z' }
    const version = (key: string, step: string, firstSeen: string, lastSeen = firstSeen) =>
      row(key, { requests: 3, step, firstSeen, lastSeen })
    const lines = buildLines(
      'promptVersion',
      [
        version('a41c9e2', 'correction', '2026-12-02T09:30:00.000Z'),
        version('9d02b7f', 'correction', '2026-10-01T08:00:00.000Z', '2026-12-01T20:00:00.000Z'),
        version('3f1c9a2', 'preference-pass', '2026-09-01T08:00:00.000Z'),
        version('5e8a001', 'feedback', '2026-11-25T08:00:00.000Z')
      ],
      period
    )

    it('says since when the newest version of a step first appeared inside the period', () => {
      expect(lines[0]?.note).toBe('since Dec 2')
      expect(lines[3]?.note).toBe('since Nov 25')
    })

    it('says until the day the version was last used when a newer version of the step exists', () => {
      expect(lines[1]?.note).toBe('until Dec 1')
    })

    it('leaves the row with no prompt version out of the notes', () => {
      const withNone = buildLines(
        'promptVersion',
        [
          { ...version('x', 'correction', '2026-12-05T08:00:00.000Z'), key: null },
          version('9d02b7f', 'correction', '2026-12-02T08:00:00.000Z', '2026-12-04T08:00:00.000Z')
        ],
        period
      )
      expect(withNone[0]?.note).toBe('')
      expect(withNone[1]?.note).toBe('since Dec 2')
    })

    it('compares the instants as dates, whatever their offset', () => {
      const [older, newer] = buildLines(
        'promptVersion',
        [
          version('a', 'correction', '2026-12-02T01:00:00.000+02:00', '2026-12-03T10:00:00.000Z'),
          version('b', 'correction', '2026-12-01T23:30:00.000Z')
        ],
        period
      )
      expect(older?.note).toBe('until Dec 3')
      expect(newer?.note).toBe('since Dec 1')
    })

    it('says nothing for a newest version that began before the period', () => {
      expect(lines[2]?.note).toBe('')
    })
  })

  it('writes no note for the other dimensions', () => {
    expect(
      buildLines('model', [row('m', { requests: 3, firstSeen: '2026-12-02T09:30:00.000Z' })], {})[0]?.note
    ).toBe('')
  })

  it('shows the title of a document row', () => {
    expect(
      buildLines('document', [row('7f3a91c2d0', { requests: 3, title: 'Chapter notes' })], {})[0]?.name
    ).toBe('Chapter notes')
  })
})

describe('footnote', () => {
  it('counts the suggestions not decided yet under the step table, as the mockup writes it', () => {
    expect(footnote('step', 81)).toBe(
      'Accepted is the share of decided suggestions you accepted; 81 are still pending.'
    )
  })

  it('keeps one note per other dimension', () => {
    expect(footnote('case', 81)).toBe(
      'One model call returns suggestions of several cases, so calls, tokens and cost cannot be split this way.'
    )
  })
})

describe('category and severity, which split like a case', () => {
  it('sorts by suggestions, as suggestions are what they count', () => {
    expect(defaultSort('category')).toBe('suggestions')
    expect(defaultSort('severity')).toBe('suggestions')
  })

  it('writes a dash where a row has no model calls', () => {
    expect(
      buildLines('category', [row('gramatica', { suggestions: 10, accepted: 5, rejected: 5 })], {})[0]
    ).toMatchObject({
      calls: { value: '–' },
      accepted: { value: '50%' }
    })
  })

  it('gives each the note of a case and a tab after Case', () => {
    expect(footnote('category', 0)).toBe(footnote('case', 0).replace('cases', 'categories'))
    expect(footnote('severity', 0)).toBe(footnote('case', 0).replace('cases', 'severities'))
    expect(DIMENSIONS.map((entry) => entry.label).slice(-3)).toEqual(['Case', 'Category', 'Severity'])
  })
})

describe('sortLines', () => {
  const lines = buildLines(
    'step',
    [
      row('a', { requests: 1, cost: 2 }),
      row('b', { requests: 9, cost: 1 }),
      row('c', { suggestions: 4, accepted: 1, rejected: 1 })
    ],
    {}
  )

  it('puts the largest first and the rows with nothing in the column last', () => {
    expect(sortLines(lines, 'cost').map((line) => line.key)).toEqual(['a', 'b', 'c'])
    expect(sortLines(lines, 'calls').map((line) => line.key)).toEqual(['b', 'a', 'c'])
    expect(sortLines(lines, 'suggestions').map((line) => line.key)).toEqual(['c', 'a', 'b'])
  })
})

describe('rowFilter', () => {
  const range = { from: '2026-11-19T00:00:00.000Z', to: '2026-12-19T00:00:00.000Z' }

  it('keeps the period and the document and adds the row as the filter of its dimension', () => {
    expect(rowFilter('step', 'correction', range, 'doc-1')).toEqual({
      ...range,
      documentKey: 'doc-1',
      step: 'correction'
    })
    expect(rowFilter('promptVersion', 'v1', range, undefined)).toEqual({ ...range, promptVersion: 'v1' })
    expect(rowFilter('case', 'error', range, undefined)).toEqual({ ...range, case: 'error' })
    expect(rowFilter('category', 'gramatica', range, undefined)).toEqual({ ...range, category: 'gramatica' })
    expect(rowFilter('severity', 'high', range, undefined)).toEqual({ ...range, severity: 'high' })
  })

  it('lets a document row replace the selected document', () => {
    expect(rowFilter('document', 'doc-2', range, 'doc-1').documentKey).toBe('doc-2')
  })

  it('adds nothing for a row with no value', () => {
    expect(rowFilter('model', null, {}, undefined)).toEqual({})
  })
})
