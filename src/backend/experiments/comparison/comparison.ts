import { anchorSpan } from '../../analysis/placement/placement.helpers'
import { labelOf, pairing, replacement } from './comparison.helpers'
import type { Comparison, ComparisonInput } from './comparison.types'

/**
 * Compares what a test produced for a part with what its recorded analysis produced and the author
 * decided. Two suggestions are the same one when they touch overlapping text. Each pairs with one of the
 * other side at most: the pair that shares the most text first. One that cannot be placed in the text
 * pairs with none.
 */
export function compare({ text, before, now, watchedId }: ComparisonInput): Comparison {
  const matches = pairing(
    before.map(({ suggestion }) => anchorSpan(suggestion, text)),
    now.map((suggestion) => anchorSpan(suggestion, text))
  )
  const pairs = before.map((recorded, index) => {
    const matched = matches.get(index)
    return { recorded, match: matched === undefined ? undefined : now[matched] }
  })
  const taken = new Set(matches.values())
  const added = now.filter((_, index) => !taken.has(index))
  const same = (pair: (typeof pairs)[number]) =>
    pair.match !== undefined && replacement(pair.match) === replacement(pair.recorded.suggestion)

  const watched = pairs.find((pair) => pair.recorded.id === watchedId)
  const rest = pairs.filter((pair) => pair !== watched)
  const accepted = rest.filter((pair) => pair.recorded.decision === 'accept')
  const rejected = rest.filter((pair) => pair.recorded.decision === 'reject')
  const acceptedLost = accepted.filter((pair) => !pair.match).length
  return {
    watched: watched ? { repeated: watched.match !== undefined, sameReplacement: same(watched) } : null,
    accepted: accepted.length,
    acceptedLost,
    sameReplacement: accepted.filter(same).length,
    rejected: rejected.length,
    rejectedBack: rejected.filter((pair) => pair.match).length,
    totalBefore: rest.length,
    totalNow: now.length - (watched?.match ? 1 : 0),
    added,
    label: labelOf(accepted.length, acceptedLost)
  }
}
