import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** Which view of the tests step the author is on: the list of tests and cards, or the canvas. */
export type StepView = 'list' | 'canvas'

/** One thing step 2 shows, read from the store: a test once in its planned order, or a stored card once in the order kept. */
export type StepEntry =
  | { kind: 'test'; key: string; test: ExperimentTest; number: number }
  | { kind: 'card'; key: string; card: CanvasCard }

/** What the tests step needs: every test and card it shows, the way to start one, the card actions and the part one replays. */
export interface TestsStepProps {
  /** Every test of the experiment, in the order it was planned. */
  tests: ExperimentTest[]
  /** The cards the agent placed, oldest first; undefined until they are read. */
  cards: CanvasCard[] | undefined
  /** The experiment's name, which the message for the agent names while there are no tests. */
  name: string
  /** Whether the experiment just started with no tests and its canvas no cards, so the step waits for the agent. */
  waiting: boolean
  starting: StartTest
  /** Which view the author is on; the list until they pick the canvas. */
  view: StepView
  onView: (view: StepView) => void
  /** Stores the option the user picked on a "Choose one" card. */
  onChoose: (cardId: string, choice: string) => void
  /** Stores what the user wrote on a card, for the agent to read. */
  onComment: (cardId: string, comment: string) => void
  /** Why the last choice or comment was refused; undefined once another is made. */
  cardError: string | undefined
  /** The author wants the recorded analysis at the part a test replays. */
  onOpenPart: (testId: string) => void
}
