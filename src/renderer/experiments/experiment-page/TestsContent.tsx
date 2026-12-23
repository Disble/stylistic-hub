import { TestsStep } from '../tests-step'
import type { TestsContentProps } from './experiment-page.types'

/**
 * What the tests step holds: every test and every card the agent placed, in the view the author picked (the list by
 * default, or the canvas); or, while the experiment just started with no tests and no cards, the wait for the agent.
 */
export function TestsContent({ detail, canvas, starting, view, onView, onOpenPart }: TestsContentProps) {
  const waiting = detail.state === 'open' && detail.tests.length === 0 && (canvas.cards ?? []).length === 0
  return (
    <TestsStep
      tests={detail.tests}
      cards={canvas.cards}
      name={detail.name}
      waiting={waiting}
      starting={starting}
      view={view}
      onView={onView}
      onChoose={canvas.choose}
      onComment={canvas.comment}
      cardError={canvas.error}
      onOpenPart={onOpenPart}
    />
  )
}
