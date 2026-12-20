import type { ExperimentPartResult, ExperimentTest } from '../../../shared/bridge'

/** What one test of the tests step needs. */
export interface TestCardProps {
  test: ExperimentTest
  /** Its place among the experiment's tests, from 1. */
  number: number
  /** The author already asked to start it: the button stays pressed until the server says it runs. */
  asked: boolean
  onStart: () => void
}

/** What the card of a test that is done, running, planned or failed shows under its definition. */
export interface TestOutcomeProps {
  test: ExperimentTest
  asked: boolean
  /** What the start button does; a test not planned has no button. */
  onStart?: (() => void) | undefined
}

/** The counts of one replayed part. */
export interface PartCountsProps {
  result: ExperimentPartResult
  /** Names the part when the test replayed more than one. */
  named: boolean
}
