import type { TextSpan } from '../../analysis/placement/placement.types'
import type { WorkflowSuggestion } from '../../analysis/schemas'
import { LEAST_ACCEPTED, NORMAL_LOSS } from './comparison.constants'
import type { LossLabel } from './comparison.types'

/** The replacement a suggestion makes; null for a comment. */
export function replacement(suggestion: WorkflowSuggestion): string | null {
  return suggestion.type === 'track-change' ? suggestion.suggestedText : null
}

/** The label for `lost` of `accepted`: one over the normal loss is doubtful, more is a worsening. */
export function labelOf(accepted: number, lost: number): LossLabel | null {
  if (accepted < LEAST_ACCEPTED) return null
  const normal = Math.round(accepted * NORMAL_LOSS)
  if (lost <= normal) return 'normal'
  return lost === normal + 1 ? 'doubtful' : 'worse'
}

/**
 * Which span of `now` each span of `before` pairs with, by index: overlapping spans, the pair sharing the
 * most characters first, each span in one pair at most. A null span (a suggestion that cannot be placed)
 * pairs with none.
 */
export function pairing(before: (TextSpan | null)[], now: (TextSpan | null)[]): Map<number, number> {
  const overlaps = before.flatMap((left, b) =>
    now.flatMap((right, n) => {
      const shared = left && right ? Math.min(left.end, right.end) - Math.max(left.start, right.start) : 0
      return shared > 0 ? [{ b, n, shared }] : []
    })
  )
  const paired = new Map<number, number>()
  const taken = new Set<number>()
  for (const { b, n } of overlaps.sort((x, y) => y.shared - x.shared)) {
    if (paired.has(b) || taken.has(n)) continue
    paired.set(b, n)
    taken.add(n)
  }
  return paired
}
