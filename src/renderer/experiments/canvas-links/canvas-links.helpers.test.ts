import { describe, expect, it } from 'vitest'
import { cardOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { linksOf } from './canvas-links.helpers'

describe('linksOf', () => {
  const place = { w: 100, h: 80 }
  const result = (id: string, testId: string, x: number, y: number) =>
    cardOf(id, { kind: 'result', data: { testId } }, { x, y, ...place })
  const requirements = cardOf('req', { kind: 'requirements', data: { items: [] } }, { x: 0, y: 0, ...place })
  const choice = (id: string, y: number) =>
    cardOf(
      id,
      { kind: 'choose_one', data: { question: 'Which?', options: ['a', 'b'] } },
      { x: 400, y, ...place }
    )

  it('joins the Requirements card to the first card of the first row at the middle of its height', () => {
    const links = linksOf([requirements, result('r1', 't-1', 150, 0)])

    expect(links).toEqual([{ x1: 100, y1: 40, x2: 150, y2: 40 }])
  })

  it('joins the Result cards of two rows, and the side cards to one line that the first of those joins', () => {
    const links = linksOf([
      result('r1', 't-1', 150, 0),
      result('r2', 't-2', 150, 200),
      choice('c1', 20),
      choice('c2', 220)
    ])

    expect(links).toContainEqual({ x1: 200, y1: 80, x2: 200, y2: 200 })
    expect(links).toContainEqual({ x1: 200, y1: 140, x2: 375, y2: 140 })
    expect(links).toContainEqual({ x1: 375, y1: 60, x2: 375, y2: 260 })
    expect(links).toContainEqual({ x1: 375, y1: 60, x2: 400, y2: 60 })
    expect(links).toContainEqual({ x1: 375, y1: 260, x2: 400, y2: 260 })
  })

  it('draws nothing while no card belongs to a test, and nothing for side cards that stand among the rows', () => {
    expect(linksOf([requirements, choice('c1', 0)])).toEqual([])
    expect(
      linksOf(
        [result('r1', 't-1', 150, 0), choice('c1', 0)].map((card) => ({
          ...card,
          x: card.kind === 'choose_one' ? 120 : card.x
        }))
      )
    ).toEqual([])
  })
})
