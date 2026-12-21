import { describe, expect, it } from 'vitest'
import type { ExperimentPartResult } from '../../../shared/bridge'
import { doneTest, spanDoneTest, spanTestOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { testVerdict, totalsOf, verdictOf } from './test-verdict.helpers'

/** A replayed part with the comparison fields a verdict reads. */
function part(comparison: Partial<ExperimentPartResult['comparison']>): ExperimentPartResult {
  return {
    chunkId: 'c',
    part: 0,
    fromCurrent: [],
    comparison: {
      watched: { repeated: false, sameReplacement: false },
      accepted: 18,
      acceptedLost: 4,
      sameReplacement: 10,
      rejected: 5,
      rejectedBack: 3,
      totalBefore: 23,
      totalNow: 19,
      added: [{}, {}],
      label: 'normal',
      ...comparison
    }
  }
}

describe('verdictOf', () => {
  it.each([
    [{}, 'The failure did not repeat; no clear damage in the rest.', 'good'],
    [
      { label: 'doubtful' },
      'The failure did not repeat; the rest lost somewhat more than normal.',
      'doubtful'
    ],
    [{ label: 'worse' }, 'The failure did not repeat; the rest lost clearly more than normal.', 'bad'],
    [
      { watched: { repeated: true, sameReplacement: true } },
      'The failure repeated; no clear damage in the rest.',
      'bad'
    ],
    [{ label: null }, 'The failure did not repeat; too few accepted suggestions to judge the rest.', 'plain'],
    [{ watched: null }, 'No clear damage in the rest.', 'good']
  ] as const)('reads %j as a sentence and a tone', (comparison, sentence, tone) => {
    expect(verdictOf(part(comparison as never))).toEqual({ sentence, tone })
  })
})

describe('totalsOf', () => {
  it('adds the counts of every part', () => {
    expect(totalsOf([part({}), part({ accepted: 2, acceptedLost: 1, added: [] })])).toEqual({
      accepted: 20,
      acceptedLost: 5,
      rejected: 10,
      rejectedBack: 6,
      totalBefore: 46,
      totalNow: 38,
      added: 2
    })
  })
})

describe('testVerdict', () => {
  it('uses the sentence of the part for a test of one part', () => {
    expect(testVerdict(doneTest('t')).sentence).toBe(
      'The failure did not repeat; no clear damage in the rest.'
    )
  })

  it('reads a test of several parts by its worst label', () => {
    const base = doneTest('t')
    const several = (labels: ('normal' | 'doubtful' | 'worse' | null)[]) => ({
      ...base,
      result: { ...base.result!, parts: labels.map((label) => part({ label })) }
    })

    expect(testVerdict(several(['normal', null])).sentence).toBe('No clear damage shows in any part.')
    expect(testVerdict(several(['normal', 'doubtful'])).tone).toBe('doubtful')
    expect(testVerdict(several(['doubtful', 'worse'])).tone).toBe('bad')
  })

  it('gives a test of one recorded step no automatic verdict, keeping its state while it has no result', () => {
    expect(testVerdict(spanDoneTest('t'))).toEqual({
      sentence: 'No automatic verdict: the two answers are yours to compare.',
      tone: 'plain'
    })
    expect(testVerdict({ ...spanTestOf('t'), state: 'running', result: null }).sentence).toBe('Running')
  })

  it('says where a test stands while it has no result', () => {
    expect(testVerdict({ ...doneTest('t'), state: 'running', result: null }).sentence).toBe('Running')
    expect(testVerdict({ ...doneTest('t'), state: 'planned', result: null }).sentence).toBe(
      'Waiting for your OK'
    )
    expect(testVerdict({ ...doneTest('t'), state: 'failed', result: null }).sentence).toBe('Failed')
  })
})
