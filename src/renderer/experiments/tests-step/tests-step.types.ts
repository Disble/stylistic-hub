import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What the tests step needs: the tests it lists, the count shown beside them, the way to start one, and its canvas. */
export interface TestsStepProps {
  /** The tests listed behind the button: the ones already started, in their original order. */
  tests: ExperimentTest[]
  /** The experiment's tests waiting for the author's OK: shown in full above this step, so counted but not listed here. */
  planned: number
  /** The original ordinal of each test among every test of the experiment, when only some are listed. */
  numbers?: ReadonlyMap<string, number>
  /** When the experiment last changed. */
  updatedAt: string
  starting: StartTest
  /** The cards of the experiment's canvas, for its miniature; undefined until they are read. */
  cards: CanvasCard[] | undefined
  /** The author asked for the canvas. */
  onOpenCanvas: () => void
}

/** What the wait for the agent needs: the experiment's name, which its message names, and the canvas. */
export interface WaitingForAgentProps extends Pick<TestsStepProps, 'cards' | 'onOpenCanvas'> {
  name: string
}
