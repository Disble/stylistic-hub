import type { ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What the tests step needs: every test it lists, the way to start one, the canvas and the part one replays. */
export interface TestsStepProps {
  /** Every test of the experiment, in the order it was planned. */
  tests: ExperimentTest[]
  /** The experiment's name, which the message for the agent names while there are no tests. */
  name: string
  /** Whether the experiment just started with no tests and its canvas no cards, so the step waits for the agent. */
  waiting: boolean
  starting: StartTest
  /** The author asked for the canvas. */
  onOpenCanvas: () => void
  /** The author wants the recorded analysis at the part a test replays. */
  onOpenPart: (testId: string) => void
}
