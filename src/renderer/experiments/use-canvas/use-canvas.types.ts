import type { CanvasCard } from '../../../shared/bridge'

/** The canvas of an experiment as a screen holds it. */
export interface Canvas {
  /** The cards, oldest first; undefined until the first read. */
  cards: CanvasCard[] | undefined
  /** Stores the option the user picked on a card; the cards are read again once the server answered. */
  choose: (cardId: string, choice: string) => void
  /** Stores what the user wrote on a card; the cards are read again once the server answered. */
  comment: (cardId: string, comment: string) => void
  /** Why the server refused the last choice or comment; undefined once another one is made. */
  error: string | undefined
}
