import { describe, expect, it } from 'vitest'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { doneTest, replayRecord, testOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { addedParagraph, describedBy, partIn, stepEntries, stepOf, wholeRows } from './result-page.helpers'

/** The analysis as the author's record holds it. */
const recorded = recordedDetail()
/** What the replay of test `t-1` recorded of it. */
const replay = replayRecord('t-1')

describe('addedParagraph', () => {
  it('marks the words a new suggestion changes inside the sentence it quotes', () => {
    const paragraph = addedParagraph(
      { context: 'He saw a big large dog.', anchor: 'big large', suggestedText: 'large' },
      0
    )

    expect(
      paragraph.map((segment) =>
        segment.kind === 'text'
          ? segment.text
          : `[${segment.suggestion.anchor}→${segment.suggestion.replacement}]`
      )
    ).toEqual(['He saw a ', '[big large→large]', ' dog.'])
  })

  it('shows the suggestion alone when its sentence does not hold its words', () => {
    expect(addedParagraph({ anchor: 'x', suggestedText: 'y', context: 'nothing like it' }, 1)).toHaveLength(1)
  })
})

describe('stepEntries', () => {
  it('lists the steps either side ran, reused ones and the model steps the replay ran again', () => {
    const entries = stepEntries(
      testOf('t', { edits: [{ pass: 'correction', old: 'a', new: 'b' }] }),
      partIn(recorded, { chunkId: 'c-1', part: 0 }),
      partIn(replay, { chunkId: 'c-1', part: 0 })
    )

    expect(entries.map(({ label, state }) => [label, state])).toEqual([
      ['Load profile', 'Reused'],
      ['Quick checks', 'Reused'],
      ['Correction', 'Ran: prompt changed'],
      ['Save', 'Test only']
    ])
  })

  it('says a model step ran, without a change, when no edit is for it, and not run when the replay lacks it', () => {
    const none = stepEntries(
      testOf('t', { edits: [] }),
      partIn(recorded, { chunkId: 'c-1', part: 0 }),
      undefined
    )

    expect(none.find(({ key }) => key === 'correction')?.state).toBe('Not run')
    const ran = stepEntries(
      testOf('t', { edits: [] }),
      partIn(recorded, { chunkId: 'c-1', part: 0 }),
      partIn(replay, { chunkId: 'c-1', part: 0 })
    )
    expect(ran.find(({ key }) => key === 'correction')?.state).toBe('Ran')
  })
})

describe('stepOf', () => {
  it('finds the step of a part on each side, and nothing on a side that has no steps', () => {
    expect(stepOf(recorded, { chunkId: 'c-1', part: 0 }, 'correction')?.span.promptVersion).toBe('a1b2c3d')
    expect(stepOf(replay, { chunkId: 'c-1', part: 0 }, 'correction')?.span.promptVersion).toBe('e5f6a7b')
    expect(stepOf({ ...replay, spans: [] }, { chunkId: 'c-1', part: 0 }, 'correction')).toBeUndefined()
  })
})

describe('describedBy', () => {
  it('names the document, the watched point and the prompt version before and after', () => {
    const test = doneTest('t-1')

    const line = describedBy({ test, number: 1, recorded, replay }, test.result!.parts[0])

    expect(line).toContain('Chapter notes · recorded on')
    expect(line).toContain('watching s-2')
    expect(line).toContain('changed: Correction, prompt a1b2c3d → e5f6a7b')
  })

  it('says a test with no edits changed nothing, and one with no watched point had no objective', () => {
    const test = { ...doneTest('t-1'), edits: [], watchedSuggestionId: null }

    const line = describedBy({ test, number: 1, recorded, replay }, undefined)

    expect(line).toContain('1 parts')
    expect(line).toContain('no objective')
    expect(line).toContain('changed: nothing')
  })
})

describe('wholeRows', () => {
  it('has a row for each part that opens it, and the totals last', () => {
    const opened: number[] = []
    const test = doneTest('t-1')

    const rows = wholeRows({ test, number: 1, recorded, replay }, (part) => opened.push(part))

    expect(rows.map(({ key }) => key)).toEqual(['c-1|0', 'all'])
    const link = rows[0]!.cells[0]
    if (typeof link === 'string' || link?.kind !== 'link') throw new Error('The part is a link.')
    link.onOpen?.()
    expect(opened).toEqual([0])
  })
})
