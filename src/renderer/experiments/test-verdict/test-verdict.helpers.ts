import type { ExperimentComparison, ExperimentPartResult, ExperimentTest } from '../../../shared/bridge'
import type { StateTone } from '../../ui/state-pill'
import { NO_NUMBERS, REST_WORDS } from './test-verdict.constants'
import type { PartTotals, Verdict } from './test-verdict.types'

/** The first letter of `text` in capitals. */
function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** What one replayed part came to: whether the failing suggestion came again, and how the rest fared. */
export function verdictOf({ comparison }: ExperimentPartResult): Verdict {
  const { watched, label } = comparison
  const rest = REST_WORDS[label ?? 'none']
  const tone =
    watched?.repeated || label === 'worse'
      ? 'bad'
      : label === 'doubtful'
        ? 'doubtful'
        : label
          ? 'good'
          : 'plain'
  if (!watched) return { sentence: `${sentenceCase(rest)}.`, tone }
  return {
    sentence: `${watched.repeated ? 'The failure repeated' : 'The failure did not repeat'}; ${rest}.`,
    tone
  }
}

/** The counts of every part of a finished test, added up. */
export function totalsOf(parts: ExperimentPartResult[]): PartTotals {
  const sum = (pick: (part: ExperimentPartResult) => number) =>
    parts.reduce((total, part) => total + pick(part), 0)
  return {
    accepted: sum((part) => part.comparison.accepted),
    acceptedLost: sum((part) => part.comparison.acceptedLost),
    rejected: sum((part) => part.comparison.rejected),
    rejectedBack: sum((part) => part.comparison.rejectedBack),
    totalBefore: sum((part) => part.comparison.totalBefore),
    totalNow: sum((part) => part.comparison.totalNow),
    added: sum((part) => part.comparison.added.length)
  }
}

/**
 * What a test came to in a sentence: that of its part when it replayed one, a sentence over all of them when it
 * replayed several, and the state in words while it has no result.
 */
export function testVerdict(test: ExperimentTest): Verdict {
  if (test.state !== 'done' || !test.result)
    return { sentence: NO_NUMBERS[test.state === 'done' ? 'failed' : test.state], tone: 'plain' }
  const { parts } = test.result
  if (parts.length === 1) return verdictOf(parts[0]!)
  const labels = parts.map(({ comparison }) => comparison.label)
  if (labels.includes('worse')) return { sentence: 'Clear worsening in at least one part.', tone: 'bad' }
  if (labels.includes('doubtful'))
    return { sentence: 'Some parts lost somewhat more than normal.', tone: 'doubtful' }
  return { sentence: 'No clear damage shows in any part.', tone: 'good' }
}

/** The tone of the pill that reads a part's loss: a normal one is quiet, a doubtful one is marked, a worse one is red. */
export function readingToneOf(label: NonNullable<ExperimentComparison['label']>): StateTone {
  return label === 'normal' ? 'neutral' : label === 'doubtful' ? 'brand' : 'danger'
}
