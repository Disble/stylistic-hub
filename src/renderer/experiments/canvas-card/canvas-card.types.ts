import type { ReactNode } from 'react'
import type { CanvasCard, CanvasCardOf, ExperimentPartResult, ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** What a card draws beyond its own data: the experiment's tests, the way to start one and to pick an option. */
export interface CardContext {
  tests: ExperimentTest[]
  starting: StartTest
  /** Stores the option the user picked on a "Choose one" card. */
  onChoose: (cardId: string, choice: string) => void
  /** Stores what the user wrote on a card, for the agent to read. */
  onComment: (cardId: string, comment: string) => void
}

/** What a card on the canvas needs. */
export interface CanvasCardViewProps {
  card: CanvasCard
  context: CardContext
  /** Whether the user is writing a comment on this card, so its box is open under it. */
  selected: boolean
  /** Opens the comment box of this card, or closes it. */
  onSelect: (open: boolean) => void
}

/** What the box where the user writes a comment needs. */
export interface CommentBoxProps {
  /** The card's title, which the box names. */
  title: string
  /** The comment already on the card, to edit; null when there is none. */
  comment: string | null
  onSend: (comment: string) => void
  onCancel: () => void
}

/** What the body of a card needs: the card, and the context. */
export interface CardBodyProps {
  card: CanvasCard
  context: CardContext
}

/** What the body of a card of one kind needs. */
export interface KindBodyProps<K extends CanvasCard['kind']> {
  card: CanvasCardOf<K>
  context: CardContext
}

/** What a card that shows a test needs: the test of an id, looked for among the experiment's, and what to draw of it. */
export interface WithTestProps {
  tests: ExperimentTest[]
  id: string
  children: (test: ExperimentTest) => ReactNode
}

/** What the body of a card that draws one stored test needs. */
export interface TestBodyProps {
  test: ExperimentTest
}

/** What the figures of one replayed part need. */
export interface PartFiguresProps {
  result: ExperimentPartResult
  /** Whether the part is named above its figures, as it is when the test replayed more than one. */
  named: boolean
}
