import { PlannedTests } from '../planned-tests'
import { TestsStep, WaitingForAgent } from '../tests-step'
import type { TestsContentProps } from './experiment-page.types'

/**
 * What the tests step holds: the planned tests in full, for the author to weigh and start, and the canvas step for the
 * tests already run, or, while the experiment just started with no tests and no cards, the wait for the agent.
 */
export function TestsContent({ detail, cards, starting, onOpenCanvas, onOpenPart }: TestsContentProps) {
  const planned = detail.tests.filter(({ state }) => state === 'planned').length
  const started = detail.tests.filter(({ state }) => state !== 'planned')
  const numbers = new Map(detail.tests.map((test, index) => [test.id, index + 1]))
  const canvasStep = planned === 0 || planned < detail.tests.length
  const waiting = detail.state === 'open' && detail.tests.length === 0 && (cards ?? []).length === 0
  return (
    <>
      {planned > 0 && (
        <PlannedTests
          tests={detail.tests}
          starting={starting}
          canvasLink={!canvasStep}
          onOpenCanvas={onOpenCanvas}
          onOpenPart={onOpenPart}
        />
      )}
      {canvasStep && waiting && (
        <WaitingForAgent name={detail.name} cards={cards} onOpenCanvas={onOpenCanvas} />
      )}
      {canvasStep && !waiting && (
        <TestsStep
          tests={started}
          planned={planned}
          numbers={numbers}
          updatedAt={detail.updatedAt}
          starting={starting}
          cards={cards}
          onOpenCanvas={onOpenCanvas}
        />
      )}
    </>
  )
}
