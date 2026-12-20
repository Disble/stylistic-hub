import { describe, expect, it } from 'vitest'
import type { ExperimentPartResult } from '../../../shared/bridge'
import { changeLine, countsOf, partsLine, usageLine } from './test-card.helpers'

/** A replayed part with the counts of the invented experiment; `comparison` and `fromCurrent` change what a case needs. */
function partOf(
  comparison: Partial<ExperimentPartResult['comparison']> = {},
  fromCurrent: ExperimentPartResult['fromCurrent'] = []
): ExperimentPartResult {
  return {
    chunkId: 'c-1',
    part: 0,
    fromCurrent,
    comparison: {
      watched: null,
      accepted: 4,
      acceptedLost: 1,
      sameReplacement: 2,
      rejected: 3,
      rejectedBack: 1,
      totalBefore: 9,
      totalNow: 8,
      added: [],
      label: null,
      ...comparison
    }
  }
}

describe('test card helpers', () => {
  it('says the usage with the plural only where it belongs', () => {
    expect(usageLine({ cost: 0.4, tokens: 900, requests: 3 })).toBe('$0.40 · 900 tokens · 3 requests')
    expect(usageLine({ cost: 0.4, tokens: 900, requests: 1 })).toContain('1 request')
    expect(usageLine({ cost: 0.4, tokens: 900, requests: 1 })).not.toContain('1 requests')
  })

  it('names every part a test replays, counting from 1', () => {
    expect(
      partsLine([
        { chunkId: 'c-1', part: 0 },
        { chunkId: 'c-2', part: 2 }
      ])
    ).toBe('part 1 of chunk c-1 · part 3 of chunk c-2')
  })

  it('says no change when a test edits nothing, and counts the edits of each pass otherwise', () => {
    expect(changeLine([])).toBe('None: it runs the hub as it is')
    expect(
      changeLine([
        { pass: 'correction', old: 'a', new: 'b' },
        { pass: 'correction', old: 'c', new: 'd' },
        { pass: 'instructions', old: 'e', new: 'f' }
      ])
    ).toBe('Correction prompt, 2 edits · Preferences pass prompt, 1 edit')
  })

  it('counts a part without the optional facts: no label, no failing suggestion, nothing from today', () => {
    expect(countsOf(partOf()).map(([name]) => name)).toEqual([
      'Accepted, no longer made',
      'Rejected, made again',
      'Same replacement',
      'Suggestions',
      'New suggestions'
    ])
  })

  it('adds the label, the failing suggestion and what came from today when the part has them', () => {
    const facts = Object.fromEntries(
      countsOf(
        partOf({ label: 'worse', watched: { repeated: true, sameReplacement: true }, added: [{}, {}] }, [
          'genre',
          'instructions'
        ])
      )
    )

    expect(facts['New suggestions']).toBe('2')
    expect(facts['Against the unchanged prompt']).toMatch(/^Worse/)
    expect(facts['The failing suggestion']).toBe('Made again, with the same replacement')
    expect(facts['From today']).toMatch(/^The record did not keep .* and .*, so today's was used$/)
  })

  it('tells a failing suggestion that came back with another replacement from one that did not', () => {
    const watched = (sameReplacement: boolean) =>
      Object.fromEntries(countsOf(partOf({ watched: { repeated: true, sameReplacement } })))[
        'The failing suggestion'
      ]

    expect(watched(false)).toBe('Made again, with another replacement')
  })
})
