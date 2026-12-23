import type { CanvasCard } from '../../../shared/bridge'
import { testOfCard } from '../canvas-card'
import { TRUNK_GAP } from './canvas-links.constants'
import type { Link } from './canvas-links.types'

/** The middle of a card's height. */
function middleOf({ y, h }: CanvasCard): number {
  return y + h / 2
}

/** The cards of each test's row, in the order the tests first appear on the canvas, each row from left to right. */
function rowsOf(cards: readonly CanvasCard[]): CanvasCard[][] {
  const rows = new Map<string, CanvasCard[]>()
  for (const card of cards) {
    const test = testOfCard(card)
    if (test !== undefined) rows.set(test, [...(rows.get(test) ?? []), card])
  }
  return [...rows.values()]
    .map((row) => row.toSorted((a, b) => a.x - b.x))
    .toSorted((a, b) => a[0]!.y - b[0]!.y)
}

/**
 * The lines the mockup draws between cards, worked out from where the cards stand: the Requirements card to the first
 * card of the first test's row; each test's Result card down to the next test's; and the cards that belong to no test,
 * which stand to the right of the rows, along one line with a short one into each, joined to the first of those
 * downward lines. Nothing is stored for them: move a card and its lines move.
 */
export function linksOf(cards: readonly CanvasCard[]): Link[] {
  const rows = rowsOf(cards)
  const first = rows[0]?.[0]
  if (!first) return []
  const links: Link[] = []
  const requirements = cards.find(({ kind }) => kind === 'requirements')
  if (requirements && requirements.x + requirements.w <= first.x)
    links.push({
      x1: requirements.x + requirements.w,
      y1: middleOf(requirements),
      x2: first.x,
      y2: middleOf(requirements)
    })

  const results = rows.map((row) => row.find(({ kind }) => kind === 'result'))
  const bridges: Link[] = []
  results.forEach((above, index) => {
    const below = results[index + 1]
    if (!above || !below) return
    const x = above.x + above.w / 2
    bridges.push({ x1: x, y1: above.y + above.h, x2: x, y2: below.y })
  })
  links.push(...bridges)

  const right = Math.max(...rows.flat().map(({ x, w }) => x + w))
  const side = cards.filter(
    (card) => testOfCard(card) === undefined && card.kind !== 'requirements' && card.x >= right
  )
  if (side.length === 0) return links
  const trunk = Math.min(...side.map(({ x }) => x)) - TRUNK_GAP
  const stubs = side.map((card) => ({ x1: trunk, y1: middleOf(card), x2: card.x, y2: middleOf(card) }))
  const bridge = bridges[0]
  if (bridge) {
    const y = (bridge.y1 + bridge.y2) / 2
    links.push({ x1: bridge.x1, y1: y, x2: trunk, y2: y })
  }
  const ys = [...stubs.map(({ y1 }) => y1), ...(bridge ? [(bridge.y1 + bridge.y2) / 2] : [])]
  links.push({ x1: trunk, y1: Math.min(...ys), x2: trunk, y2: Math.max(...ys) }, ...stubs)
  return links
}
