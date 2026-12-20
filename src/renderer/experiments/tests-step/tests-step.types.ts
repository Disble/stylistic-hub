import type { ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What the tests step needs: the experiment's tests, and the way to start one. */
export interface TestsStepProps {
  tests: ExperimentTest[]
  /** When the experiment last changed. */
  updatedAt: string
  starting: StartTest
}
