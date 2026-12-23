import type { CanvasCard, CardKind, ExperimentRepository } from '../../ports/experiment-repository'

/** A card that shows one stored test names it. */
type TestRef = { testId: string }

/** The data a card of each kind takes, as the shared card schema of the adapters validates it. */
type CardData = {
  requirements: { items: { text: string; met?: boolean | undefined }[] }
  replay_plan: TestRef
  progress: TestRef
  result: TestRef
  text_before_now: TestRef & { chunkId: string; part: number }
  choose_one: { question: string; options: string[] }
  built: { title: string; html: string }
  conclusion: { headline: string; text: string; testIds: string[] }
}

/**
 * What a card draws: its kind and the data that kind takes. The adapters check the shape; the canvas checks the tests
 * it names.
 */
export type CardContent = { [K in CardKind]: { kind: K; data: CardData[K] } }[CardKind]

/** The data of a "Choose one" card. */
export type ChoiceData = CardData['choose_one']

/** Where a card goes and how big it is; what is left out is chosen by the canvas. */
interface Placement {
  x?: number | undefined
  y?: number | undefined
  w?: number | undefined
  h?: number | undefined
}

/** A card to place on an experiment's canvas. */
interface PlaceInput extends Placement {
  experimentId: string
  content: CardContent
}

/** A change to a card: its place or size, its content, or both; the kind of the content must be the card's. */
interface ChangeInput extends Placement {
  cardId: string
  content?: CardContent | undefined
}

/** What the canvas needs: the experiments' store. */
export interface CanvasDeps {
  repository: Pick<
    ExperimentRepository,
    'get' | 'test' | 'cards' | 'card' | 'addCard' | 'changeCard' | 'removeCard' | 'choose' | 'comment'
  >
}

/**
 * The cards on the canvas of an experiment. A card that shows a test names it and draws from the stored test, so
 * every number on it comes from the hub; the canvas refuses a test of another experiment.
 */
export interface CanvasService {
  /** The experiment's cards, oldest first; rejects when there is no such experiment. */
  cards(experimentId: string): Promise<CanvasCard[]>
  /** Rejects for an experiment, a test or a part that is not there. */
  place(input: PlaceInput): Promise<CanvasCard>
  /** Rejects for a card that is not there, content of another kind, or a test that is not the experiment's. */
  change(input: ChangeInput): Promise<CanvasCard>
  /** Rejects when there is no such card. */
  remove(cardId: string): Promise<void>
  /** Stores what the user picked; rejects unless the card is a "Choose one" and the choice one of its options. */
  choose(cardId: string, choice: string): Promise<CanvasCard>
  /** Stores what the user wrote on a card of any kind, replacing the comment before; rejects when there is no such card. */
  comment(cardId: string, comment: string): Promise<CanvasCard>
}
