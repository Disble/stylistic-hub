import { describe, expect, it } from 'vitest'
import type { WorkflowSuggestion } from '../../analysis/schemas'
import { compare } from './comparison'
import type { DecidedSuggestion } from './comparison.types'

/** The part compared: every word is unique, so an anchor names one place. */
const TEXT = 'uno dos tres cuatro cinco seis siete ocho nueve diez'

/** A replacement of one word of the text. */
function change(anchor: string, suggestedText = anchor.toUpperCase()): WorkflowSuggestion {
  return {
    type: 'track-change',
    context: TEXT,
    anchor,
    suggestedText,
    justification: 'j',
    category: 'estilo',
    severity: 'low'
  }
}

/** A suggestion of the recorded analysis with the author's decision on it. */
function decided(id: string, anchor: string, decision: DecidedSuggestion['decision']): DecidedSuggestion {
  return { id, suggestion: change(anchor), decision }
}

describe('comparison of a replayed part with its recorded analysis', () => {
  it('counts what the author accepted and lost, rejected and got again, and what is new', () => {
    const before = [
      decided('a', 'uno', 'accept'),
      decided('b', 'dos', 'accept'),
      decided('c', 'tres', 'accept'),
      decided('d', 'cuatro', 'reject'),
      decided('e', 'cinco', 'reject'),
      decided('f', 'seis', null)
    ]
    const now = [change('uno'), change('dos', 'otra cosa'), change('cuatro'), change('diez')]

    expect(compare({ text: TEXT, before, now })).toEqual({
      watched: null,
      accepted: 3,
      acceptedLost: 1,
      sameReplacement: 1,
      rejected: 2,
      rejectedBack: 1,
      totalBefore: 6,
      totalNow: 4,
      added: [change('diez')],
      label: null
    })
  })

  it('reports the watched suggestion apart and leaves it out of every count', () => {
    const before = [decided('a', 'uno', 'accept'), decided('w', 'dos', 'reject')]

    const back = compare({ text: TEXT, before, now: [change('uno'), change('dos')], watchedId: 'w' })
    const gone = compare({ text: TEXT, before, now: [change('uno')], watchedId: 'w' })

    expect(back).toMatchObject({
      watched: { repeated: true, sameReplacement: true },
      rejected: 0,
      rejectedBack: 0,
      totalBefore: 1,
      totalNow: 1
    })
    expect(gone).toMatchObject({ watched: { repeated: false, sameReplacement: false }, totalNow: 1 })
  })

  it('matches by the stretch of text touched, each new suggestion with one recorded at most', () => {
    const before = [decided('a', 'uno dos', 'accept'), decided('b', 'tres', 'accept')]

    const result = compare({ text: TEXT, before, now: [change('dos tres')] })

    expect(result).toMatchObject({ acceptedLost: 1, added: [] })
  })

  it('counts a comment made again on the same text as the same replacement', () => {
    const comment: WorkflowSuggestion = {
      type: 'comment-only',
      context: TEXT,
      anchor: 'uno',
      justification: 'j',
      category: 'estilo',
      severity: 'low'
    }

    const result = compare({
      text: TEXT,
      before: [{ id: 'a', suggestion: comment, decision: 'accept' }],
      now: [comment]
    })

    expect(result).toMatchObject({ acceptedLost: 0, sameReplacement: 1 })
  })

  it('pairs each new suggestion with the recorded one it shares most text with', () => {
    const before = [decided('a', 'uno dos', 'accept'), decided('b', 'tres cuatro', 'accept')]

    const result = compare({ text: TEXT, before, now: [change('dos tres cuatro'), change('uno')] })

    expect(result).toMatchObject({ acceptedLost: 0, added: [] })
  })

  it('treats a suggestion it cannot place in the text as not there', () => {
    const lost = { ...change('uno'), anchor: 'no está' }

    const result = compare({ text: TEXT, before: [decided('a', 'uno', 'accept')], now: [lost] })

    expect(result).toMatchObject({ acceptedLost: 1, totalNow: 1, added: [lost] })
  })

  it('labels the accepted lost against what an unchanged flow loses, from 15 accepted on', () => {
    const words = Array.from({ length: 18 }, (_, i) => `p${i}x`)
    const text = words.join(' ')
    const before = words.map((word, i) => ({
      id: String(i),
      suggestion: { ...change(word), context: text },
      decision: 'accept' as const
    }))
    const keeping = (lost: number) =>
      compare({ text, before, now: before.slice(lost).map((b) => b.suggestion) }).label

    expect([keeping(5), keeping(6), keeping(7)]).toEqual(['normal', 'doubtful', 'worse'])
    expect(compare({ text, before: before.slice(0, 14), now: [] }).label).toBeNull()
  })
})
