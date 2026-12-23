import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import type { CardContext } from '../canvas-card'

/** The line over the cards of one test: where its row starts and what it says. */
export interface RowLabel {
  testId: string
  x: number
  y: number
  text: string
}

/** A test the agent placed no card for: its number and the place of the display-only card the canvas shows for it. */
export interface FallbackPlace {
  test: ExperimentTest
  number: number
  x: number
  y: number
}

/** What the canvas view of the tests step needs: the cards the agent placed, the tests and the actions on cards. */
export interface StepCanvasProps {
  tests: ExperimentTest[]
  cards: CanvasCard[]
  context: CardContext
  /** The stored card whose comment box is open, if any. */
  commenting: string | undefined
  /** Opens the comment box of a stored card, or closes it. */
  onSelect: (cardId: string, open: boolean) => void
}
