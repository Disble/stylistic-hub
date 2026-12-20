import { formatCount } from '../../metrics/format'
import type { RecordedPart } from '../recorded-parts'

/** The size of a part's text, rounded to the hundred as the mockup does: `about 5,800 characters`. */
export function sizeOf(part: RecordedPart): string {
  const length = part.text.length
  return length < 100
    ? `${length} characters`
    : `about ${formatCount(Math.round(length / 100) * 100)} characters`
}

/** What the author decided over the part's suggestions: `18 accepted · 6 rejected · 0 undecided`. */
export function decidedLine(part: RecordedPart): string {
  const count = (decision: 'accept' | 'reject' | null) =>
    part.suggestions.filter((suggestion) => suggestion.decision === decision).length
  return `${count('accept')} accepted · ${count('reject')} rejected · ${count(null)} undecided`
}

/** Said under the text when some suggestions cannot be found in it. */
export function unplacedLine(count: number): string {
  return `${count} ${count === 1 ? 'suggestion' : 'suggestions'} could not be found in the recorded text.`
}
