import { describe, expect, it } from 'vitest'
import { cardOf, testOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { rowLabelsOf } from './canvas-screen.helpers'

describe('rowLabelsOf', () => {
  const card = (id: string, testId: string, x: number, y: number) =>
    cardOf(id, { kind: 'progress', data: { testId } }, { x, y })

  it('puts the day, the part and the change of each test over the first card of its row', () => {
    const tests = [testOf('t-1', { createdAt: '2026-12-19T22:10:00.000Z' })]

    expect(rowLabelsOf([card('a', 't-1', 650, 340), card('b', 't-1', 330, 360)], tests)).toEqual([
      {
        testId: 't-1',
        x: 330,
        y: 302,
        text: expect.stringMatching(/^Dec 19 · part \d+ · .+ prompt, 1 edit$/)
      }
    ])
  })

  it('says how many parts a test of several has, and leaves out a test with no card', () => {
    const several = testOf('t-1', {
      parts: [
        { chunkId: 'c', part: 0 },
        { chunkId: 'c', part: 1 }
      ]
    })

    const labels = rowLabelsOf([card('a', 't-1', 0, 100)], [several, testOf('t-2')])

    expect(labels.map(({ testId, text }) => [testId, text.includes('2 parts')])).toEqual([['t-1', true]])
  })
})
