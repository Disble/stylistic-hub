import { TestsStep } from '../tests-step'
import type { TestsContentProps } from './experiment-page.types'

/**
 * What the tests step holds: every test of the experiment, in the order it was planned, each in its card, and after
 * them the way to the canvas; or, while the experiment just started with no tests and no cards, the wait for the agent.
 */
export function TestsContent({ detail, cards, starting, onOpenCanvas, onOpenPart }: TestsContentProps) {
  const waiting = detail.state === 'open' && detail.tests.length === 0 && (cards ?? []).length === 0
  return (
    <TestsStep
      tests={detail.tests}
      name={detail.name}
      waiting={waiting}
      starting={starting}
      onOpenCanvas={onOpenCanvas}
      onOpenPart={onOpenPart}
    />
  )
}
