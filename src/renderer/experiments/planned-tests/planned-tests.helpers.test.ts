import { describe, expect, it } from 'vitest'
import type { ExperimentTest } from '../../../shared/bridge'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { groupsOf, introOf, replayedParts } from './planned-tests.helpers'

/** The system text of the recorded correction: five lines, the second repeated at the end. */
const SYSTEM = [
  'Fix spelling and grammar.',
  'Suggest a more precise word.',
  'Explain each change.',
  'Categories: spelling, style.',
  'Suggest a more precise word.'
].join('\n')

/** The recorded analysis, its correction of part 1 with that system text and version `v-fix`. */
function detail(system = SYSTEM) {
  const recorded = recordedDetail()
  return {
    ...recorded,
    spans: recorded.spans.map((span) =>
      span.id === 'p0-fix' ? { ...span, system, promptVersion: 'v-fix' } : span
    )
  }
}

/** A planned test of part 1, or of `parts`, with these edits. */
function test(edits: ExperimentTest['edits'], parts = [{ chunkId: 'c-1', part: 0 }]): ExperimentTest {
  return {
    id: 't-1',
    experimentId: 'e-1',
    analysisId: 'an-1',
    parts,
    edits,
    watchedSuggestionId: null,
    expects: null,
    state: 'planned',
    estimate: { cost: 0.4, tokens: 900, requests: 3 },
    result: null,
    error: null,
    createdAt: '2026-12-19T22:00:00.000Z',
    finishedAt: null
  }
}

describe('groupsOf', () => {
  it('places a changed line between one line of context on each side, numbered as the recorded text counts them', () => {
    const [group] = groupsOf(
      test([{ pass: 'correction', old: 'Explain each change.', new: 'Explain each change briefly.' }]),
      detail()
    )

    expect(group).toMatchObject({ pass: 'correction', where: 'system', version: 'v-fix' })
    expect(group?.changes).toEqual([
      {
        number: 1,
        editIndex: 0,
        edit: { pass: 'correction', old: 'Explain each change.', new: 'Explain each change briefly.' },
        total: 5,
        text: SYSTEM,
        places: [
          {
            at: 55,
            first: 2,
            last: 4,
            lines: [
              { kind: 'context', number: 2, text: 'Suggest a more precise word.' },
              { kind: 'removed', number: 3, text: 'Explain each change.' },
              { kind: 'added', number: 3, text: 'Explain each change briefly.' },
              { kind: 'context', number: 4, text: 'Categories: spelling, style.' }
            ]
          }
        ]
      }
    ])
  })

  it('shows an added line alone, the line after it counted after the addition', () => {
    const [group] = groupsOf(
      test([
        {
          pass: 'correction',
          old: 'Categories: spelling, style.',
          new: 'Categories: spelling, style.\nA synonym is no correction.'
        }
      ]),
      detail()
    )

    expect(group?.changes[0]?.places).toEqual([
      {
        at: 76,
        first: 4,
        last: 6,
        lines: [
          { kind: 'context', number: 4, text: 'Categories: spelling, style.' },
          { kind: 'added', number: 5, text: 'A synonym is no correction.' },
          { kind: 'context', number: 6, text: 'Suggest a more precise word.' }
        ]
      }
    ])
  })

  it('lists every place a repeated text is replaced, as the replay replaces them all', () => {
    const [group] = groupsOf(
      test([{ pass: 'correction', old: 'Suggest a more precise word.', new: 'Suggest a word.' }]),
      detail()
    )

    expect(group?.changes[0]?.places.map(({ first, last }) => [first, last])).toEqual([
      [1, 3],
      [4, 5]
    ])
    expect(group?.changes[0]?.places[1]?.lines).toEqual([
      { kind: 'context', number: 4, text: 'Categories: spelling, style.' },
      { kind: 'removed', number: 5, text: 'Suggest a more precise word.' },
      { kind: 'added', number: 5, text: 'Suggest a word.' }
    ])
  })

  it('gives each exact occurrence its own match offset even when both are on the same line', () => {
    const [group] = groupsOf(
      test([{ pass: 'correction', old: 'Suggest a word', new: 'Suggest one word' }]),
      detail('Fix.\nSuggest a word and Suggest a word.')
    )

    expect(group?.changes[0]?.places.map(({ at, first, last }) => [at, first, last])).toEqual([
      [5, 1, 2],
      [24, 1, 2]
    ])
  })

  it('shows an identical variant shared by two selected parts once, with both parts named', () => {
    const recorded = recordedDetail()
    const shared = {
      ...recorded,
      spans: recorded.spans.map((span) =>
        span.step === 'correction'
          ? {
              ...span,
              system: 'Shared system rule.',
              input: `Part ${span.part} text.`,
              promptVersion: 'v-shared'
            }
          : span
      )
    }
    const groups = groupsOf(
      test(
        [{ pass: 'correction', old: 'Shared system rule.', new: 'Shared rule.' }],
        [
          { chunkId: 'c-1', part: 0 },
          { chunkId: 'c-1', part: 1 }
        ]
      ),
      shared
    )

    expect(groups).toHaveLength(1)
    expect(groups[0]).toMatchObject({
      where: 'system',
      version: 'v-shared',
      part: 'Parts 1 and 2',
      changes: [{ number: 1, editIndex: 0 }]
    })
    expect(groups[0]?.changes).toHaveLength(1)
  })

  it('groups the changes by step and by the text they are in, and numbers them in the order shown', () => {
    const groups = groupsOf(
      test([
        { pass: 'correction', old: 'Fix spelling', new: 'Fix all spelling' },
        { pass: 'correction', old: 'Irene climbed', new: 'Irene walked' },
        { pass: 'correction', old: 'Explain each change.', new: 'Explain.' }
      ]),
      detail()
    )

    expect(groups.map(({ where, changes }) => [where, changes.map(({ number }) => number)])).toEqual([
      ['system', [1, 2]],
      ['prompt', [3]]
    ])
    expect(groups[1]?.changes[0]?.edit.old).toBe('Irene climbed')
    expect(groups[1]?.changes[0]?.total).toBe(2)
  })

  it('says a change is not placed when the record lacks the step, its text, or the text the change replaces', () => {
    const groups = groupsOf(
      test([
        { pass: 'instructions', old: 'Respect the voseo.', new: 'Keep the voseo.' },
        { pass: 'correction', old: 'Nowhere in the prompt', new: 'x' }
      ]),
      detail()
    )

    expect(groups).toEqual([
      {
        key: 'instructions|',
        pass: 'instructions',
        where: null,
        version: null,
        part: null,
        changes: [
          {
            number: 1,
            editIndex: 0,
            edit: { pass: 'instructions', old: 'Respect the voseo.', new: 'Keep the voseo.' },
            total: null,
            text: null,
            places: []
          }
        ]
      },
      {
        key: 'correction|',
        pass: 'correction',
        where: null,
        version: null,
        part: null,
        changes: [
          {
            number: 2,
            editIndex: 1,
            edit: { pass: 'correction', old: 'Nowhere in the prompt', new: 'x' },
            total: null,
            text: null,
            places: []
          }
        ]
      }
    ])
  })

  it('places nothing before the record is read', () => {
    const groups = groupsOf(test([{ pass: 'correction', old: 'Explain each change.', new: 'x' }]), undefined)

    expect(groups[0]).toMatchObject({ where: null, changes: [{ number: 1, places: [], text: null }] })
  })

  it('has no group for a test that changes nothing', () => {
    expect(groupsOf(test([]), detail())).toEqual([])
  })
})

describe('introOf', () => {
  it('counts the changes and the steps they are in, and says they run together when there are several', () => {
    const one = groupsOf(test([{ pass: 'correction', old: 'Fix spelling', new: 'x' }]), detail())
    const three = groupsOf(
      test([
        { pass: 'correction', old: 'Fix spelling', new: 'x' },
        { pass: 'correction', old: 'Explain each change.', new: 'y' },
        { pass: 'instructions', old: 'Respect', new: 'z' }
      ]),
      detail()
    )

    expect(introOf(one, 1)).toEqual({ title: '1 change in 1 step', text: undefined })
    expect(introOf(three, 1)).toEqual({
      title: '3 changes in 2 steps, applied together in one replay',
      text: 'The replay runs the whole analysis of the part with all three changes at once, so you see how they work together, not each one alone.'
    })
    expect(introOf(three, 2).text).toContain('of the parts with all three changes')
    expect(introOf([], 1)).toEqual({ title: 'No change: it runs the hub as it is', text: undefined })
  })
})

describe('replayedParts', () => {
  it('names the parts a test replays as the record numbers them, and by chunk when the record lacks one', () => {
    expect(replayedParts([{ chunkId: 'c-1', part: 1 }], detail())).toBe('part 2')
    expect(
      replayedParts(
        [
          { chunkId: 'c-1', part: 0 },
          { chunkId: 'c-1', part: 1 }
        ],
        detail()
      )
    ).toBe('parts 1 and 2')
    expect(replayedParts([{ chunkId: 'c-9', part: 4 }], detail())).toBe('part 5 of chunk c-9')
    expect(replayedParts([{ chunkId: 'c-1', part: 0 }], undefined)).toBe('part 1 of chunk c-1')
  })
})
