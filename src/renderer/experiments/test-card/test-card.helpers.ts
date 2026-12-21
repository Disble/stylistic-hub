import type {
  ExperimentComparison,
  ExperimentPartResult,
  ExperimentTest,
  ExperimentUsage
} from '../../../shared/bridge'
import { formatCost, formatCount, formatTokens } from '../../metrics/format'
import { stepLabel } from '../../datasets/recorded-parts'
import { FROM_CURRENT, LABEL_TEXT, RECORDED_STEPS } from './test-card.constants'

/** The recorded step a test of one step names in its stored edits; nothing when they name no known step. */
function spanStepOf(edits: ExperimentTest['edits']): string | undefined {
  const pass = edits[0]?.pass
  return pass !== undefined && RECORDED_STEPS.includes(pass) ? pass : undefined
}

/** How a test of one recorded step is named: its step when the stored plan carries it, else its recorded request id. */
export function spanLabel(test: Pick<ExperimentTest, 'edits' | 'spanId'>): string {
  const step = spanStepOf(test.edits)
  return step === undefined ? `recorded request ${test.spanId}` : `recorded step ${step}`
}

/** `$0.40 · 900 tokens · 3 requests`: what a test spent or is estimated to spend. */
export function usageLine({ cost, tokens, requests }: ExperimentUsage): string {
  return `${formatCost(cost)} · ${formatTokens(tokens)} tokens · ${requests} ${requests === 1 ? 'request' : 'requests'}`
}

/** The parts a test replays, as the record names them: the chunk and the part in it, counting parts from 1. */
export function partsLine(parts: ExperimentTest['parts']): string {
  return parts.map(({ chunkId, part }) => `part ${part + 1} of chunk ${chunkId}`).join(' · ')
}

/** The change a test tries: the passes whose prompt it edits and how many edits each has; none runs the code as it is. */
export function changeLine(edits: ExperimentTest['edits']): string {
  if (edits.length === 0) return 'None: it runs the hub as it is'
  const counts = new Map<string, number>()
  for (const { pass } of edits) counts.set(pass, (counts.get(pass) ?? 0) + 1)
  return [...counts]
    .map(([pass, count]) => `${stepLabel(pass)} prompt, ${count} ${count === 1 ? 'edit' : 'edits'}`)
    .join(' · ')
}

/** Whether the suggestion the test is about came again, in words. */
function watchedLine(watched: NonNullable<ExperimentComparison['watched']>): string {
  if (!watched.repeated) return 'Not made again'
  return watched.sameReplacement
    ? 'Made again, with the same replacement'
    : 'Made again, with another replacement'
}

/** The facts of one replayed part, in the order the comparison states them; every one is a count of this part. */
export function countsOf({ comparison, fromCurrent }: ExperimentPartResult): [string, string][] {
  const stillMade = comparison.accepted - comparison.acceptedLost
  return [
    ['Accepted, no longer made', `${comparison.acceptedLost} of ${formatCount(comparison.accepted)}`],
    ['Rejected, made again', `${comparison.rejectedBack} of ${formatCount(comparison.rejected)}`],
    ['Same replacement', `${comparison.sameReplacement} of ${stillMade} accepted still made`],
    ['Suggestions', `${comparison.totalBefore} before · ${comparison.totalNow} now`],
    ['New suggestions', String(comparison.added.length)],
    ...(comparison.label
      ? [['Against the unchanged prompt', LABEL_TEXT[comparison.label]] as [string, string]]
      : []),
    ...(comparison.watched
      ? [['The failing suggestion', watchedLine(comparison.watched)] as [string, string]]
      : []),
    ...(fromCurrent.length > 0
      ? [
          [
            'From today',
            `The record did not keep ${fromCurrent.map((kept) => FROM_CURRENT[kept]).join(' and ')}, so today's was used`
          ] as [string, string]
        ]
      : [])
  ]
}
