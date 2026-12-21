import type { z } from 'zod'
import type {
  CanvasCardSchema,
  ExperimentDetailSchema,
  ExperimentSummarySchema,
  TestSchema
} from '../experiments'
import type { ObservabilityAnalysisDetail } from './bridge.observability.types'

/** An experiment on the list, with what its tests add up to: what `GET /experiments` answers. */
export type ExperimentSummary = z.infer<typeof ExperimentSummarySchema>

/** The suggestion an experiment starts from, with where the record says it was made. */
export type ExperimentProblem = NonNullable<ExperimentSummary['problem']>

/** One test of an experiment: its state, estimate and, once done, what it spent and its counts per part. */
export type ExperimentTest = z.infer<typeof TestSchema>

/** One experiment with its tests, the newest last. */
export type ExperimentDetail = z.infer<typeof ExperimentDetailSchema>

/** What model requests cost: money, tokens and how many requests. */
export type ExperimentUsage = ExperimentTest['estimate']

/** What a replayed part came to, in counts, against what the author did with the recorded one. */
export type ExperimentPartResult = NonNullable<ExperimentTest['result']>['parts'][number]

/** The counts of one replayed part. */
export type ExperimentComparison = ExperimentPartResult['comparison']

/** One card on an experiment's canvas: its kind and the data that kind draws, where it is and what the user picked. */
export type CanvasCard = z.infer<typeof CanvasCardSchema>

/** The kind of a canvas card. */
export type CanvasCardKind = CanvasCard['kind']

/** The data of the card of kind `K`. */
export type CanvasCardOf<K extends CanvasCardKind> = Extract<CanvasCard, { kind: K }>

/** An experiment's canvas as `window.hub.experiments` reads and answers it: its cards, and what the user puts on them. */
interface ExperimentCanvasBridge {
  /** The cards on an experiment's canvas, oldest first; rejects when there is no such experiment. */
  canvas(experimentId: string): Promise<CanvasCard[]>
  /** Stores the option the user picked on a "Choose one" card, for the agent to read; answers the card. */
  choose(cardId: string, choice: string): Promise<CanvasCard>
  /** Stores what the user wrote on a card of any kind, for the agent to read; replaces the comment before; answers the card. */
  comment(cardId: string, comment: string): Promise<CanvasCard>
}

/** `window.hub.experiments`: start, read and finish experiments, start their tests and read what a test kept, and their canvas. */
export interface ExperimentsBridge extends ExperimentCanvasBridge {
  /**
   * Starts an experiment from a suggestion of the hub, named by the user; answers the new experiment's id, which is
   * what the hub needs to open its page. Rejects when the hub has no such suggestion or the record cannot place it.
   */
  open(name: string, suggestionId: string): Promise<string>
  /** The experiments the agent opened, the one changed last first, with what their tests add up to. */
  list(): Promise<ExperimentSummary[]>
  /** One experiment with its tests, the newest last; rejects when there is none. */
  get(experimentId: string): Promise<ExperimentDetail>
  /**
   * Starts a planned test, which spends model tokens up to its estimate: the only call that does. Answers at
   * once with the test running; rejects when it is not planned.
   */
  startTest(testId: string): Promise<ExperimentTest>
  /** Finishes an experiment, as the user ends the session; answers it closed. Rejects when it is already closed. */
  close(experimentId: string): Promise<ExperimentDetail>
  /**
   * What the tests' record kept of a test: its replayed steps and suggestions, in the shape of a recorded analysis
   * (its `analysisId` is the test's); empty for a test that has not run. Rejects when there is no such test.
   */
  testRecord(testId: string): Promise<ObservabilityAnalysisDetail>
}
