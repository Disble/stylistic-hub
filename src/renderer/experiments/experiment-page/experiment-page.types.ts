import type { CanvasCard, ExperimentDetail } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What the content of the tests step needs: the experiment, its canvas, the way to start a test and where to go. */
export interface TestsContentProps {
  detail: ExperimentDetail
  /** The cards of the canvas; undefined until they are read. */
  cards: CanvasCard[] | undefined
  starting: StartTest
  onOpenCanvas: () => void
  onOpenPart: (testId: string) => void
}

/** What the experiment page needs from its screen. */
export interface ExperimentPageProps {
  /** The experiment to show. */
  id: string
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
  /** The author asked for the experiment's canvas. */
  onOpenCanvas: () => void
  /** The author wants the recorded analysis the problem is in, or, with `true`, the screen of its suggestion. */
  onOpenAnalysis: (suggestion: boolean) => void
  /** The author wants the recorded analysis at the part a planned test replays. */
  onOpenPart: (testId: string) => void
  /** The author opened the result of a finished test from the results step. */
  onOpenResult: (testId: string, part: number | 'all') => void
  /** The author asked for every test of the experiment. */
  onOpenTests: () => void
}
