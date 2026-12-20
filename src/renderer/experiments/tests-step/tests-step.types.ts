import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What the tests step needs: the experiment's tests, the way to start one, and its canvas. */
export interface TestsStepProps {
  tests: ExperimentTest[]
  /** When the experiment last changed. */
  updatedAt: string
  starting: StartTest
  /** The cards of the experiment's canvas, for its miniature; undefined until they are read. */
  cards: CanvasCard[] | undefined
  /** The author asked for the canvas. */
  onOpenCanvas: () => void
}
