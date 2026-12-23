import type { Comparison } from '../../experiments/comparison'
import type { ReplayResult, SpanProvenance, TestEdit } from '../../experiments/replay'

/** Whether an experiment still takes tests. */
export type ExperimentState = 'open' | 'closed'

/** Where a test is: written down, started, finished, or stopped by an error. */
export type TestState = 'planned' | 'running' | 'done' | 'failed'

/** The suggestion an experiment starts from, with where it was made. */
interface ExperimentProblem {
  suggestionId: string
  analysisId: string
  chunkId: string
  part: number
}

/** A line of inquiry: a name, the problem it starts from (none when it starts from no suggestion) and its tests. */
export interface Experiment {
  id: string
  name: string
  state: ExperimentState
  problem: ExperimentProblem | null
  /** What the agent wants to find out; null until it says. */
  question: string | null
  createdAt: string
  updatedAt: string
}

/** One part of a recorded analysis. */
export interface PartRef {
  chunkId: string
  part: number
}

/** What model requests cost: money, tokens of every kind and how many requests. */
export interface Usage {
  cost: number
  tokens: number
  requests: number
}

/** What one replayed part came to, set against what the author did with the recorded one. */
export interface PartResult extends PartRef {
  comparison: Comparison
  fromCurrent: ReplayResult['fromCurrent']
}

/** What a test of one recorded model step came to: its answer before and after, each with the model it ran with; no verdict. */
interface SpanResult {
  /** The recorded request that was sent again. */
  spanId: string
  /** The recorded step it belongs to. */
  step: string
  /** The answer the recorded request submitted, as the record kept it. */
  before: Record<string, unknown>
  /** The answer the replayed request submitted. */
  after: Record<string, unknown>
  /** The model, tier and prompt version each side ran with, so neither is taken for the other. */
  provenance: { recorded: SpanProvenance; replay: SpanProvenance }
}

/** What a finished test came to: each part, and what the test spent in all. */
export interface TestResult extends Usage {
  parts: PartResult[]
  /** What a test of one recorded model step came to; absent or null for a test of parts. */
  span?: SpanResult | null
}

/** A replay of some parts of a recorded analysis, with the change it tries, kept to run or repeat later. */
export interface ExperimentTest {
  id: string
  experimentId: string
  /** The recorded analysis it replays; empty for a test of one recorded step that belongs to no analysis. */
  analysisId: string
  parts: PartRef[]
  /** The recorded model step the test sends again; absent for a test of parts. */
  spanId?: string
  edits: TestEdit[]
  /** The recorded suggestion the test is about; null when none. */
  watchedSuggestionId: string | null
  /** What the agent expects the test to show; null when it said nothing. */
  expects: string | null
  state: TestState
  /** What the record holds for the model requests of these parts: about what a run would spend. */
  estimate: Usage
  /** Null until the test is done. */
  result: TestResult | null
  /** Null unless the test failed. */
  error: string | null
  createdAt: string
  /** When it was done or failed; null before. */
  finishedAt: string | null
}

/** A new experiment, before it is stored. */
export interface NewExperiment {
  id: string
  name: string
  problem: ExperimentProblem | null
  question?: string | null | undefined
}

/** A new test, which starts `planned`. */
export type NewTest = Pick<
  ExperimentTest,
  'id' | 'experimentId' | 'analysisId' | 'parts' | 'edits' | 'watchedSuggestionId' | 'estimate'
> &
  Partial<Pick<ExperimentTest, 'expects' | 'spanId'>>

/** What a card of the canvas draws: a prebuilt card the agent asks for by name, or `built`, a view the agent wrote. */
export type CardKind =
  | 'requirements'
  | 'replay_plan'
  | 'progress'
  | 'result'
  | 'text_before_now'
  | 'choose_one'
  | 'built'
  | 'conclusion'

/** A card on an experiment's canvas: where it is, how big, and the data its kind draws. */
export interface CanvasCard {
  id: string
  experimentId: string
  kind: CardKind
  x: number
  y: number
  w: number
  h: number
  /** What the agent gave for this kind; a card that shows a test names it here and draws from the test. */
  data: Record<string, unknown>
  /** What the user picked on a "Choose one" card; null before, and for every other kind. */
  choice: string | null
  /** What the user wrote on the card for the agent, any kind; null before. */
  comment: string | null
  createdAt: string
  updatedAt: string
}

/** A new card, before it is stored. */
export type NewCard = Pick<CanvasCard, 'id' | 'experimentId' | 'kind' | 'x' | 'y' | 'w' | 'h' | 'data'>

/** What a change to a card may set; new `data` clears the choice, since the options may have changed. */
export type CardChange = Partial<Pick<CanvasCard, 'x' | 'y' | 'w' | 'h' | 'data'>>

/** The hub's record of experiments and their tests. */
export interface ExperimentRepository {
  create(experiment: NewExperiment): Experiment
  /** Most recently changed first. */
  list(): Experiment[]
  get(id: string): Experiment | undefined
  /** Stores a test as `planned`; throws when its experiment does not exist. */
  addTest(test: NewTest): ExperimentTest
  test(id: string): ExperimentTest | undefined
  /** An experiment's tests, oldest first. */
  tests(experimentId: string): ExperimentTest[]
  /** Sets what the agent wants to find out, replacing the question before; false, changing nothing, for one not there. */
  setQuestion(id: string, question: string): boolean
  /** Moves an `open` experiment to `closed`; false, changing nothing, for one already closed or not there. */
  close(id: string): boolean
  /** Moves a `planned` test to `running`; false, changing nothing, for a test in any other state. */
  start(id: string): boolean
  /** Stores the result of a `running` test and marks it `done`. */
  finish(id: string, result: TestResult): void
  /** Marks a `running` test `failed` with the reason. */
  fail(id: string, error: string): void
  /** An experiment's cards, oldest first. */
  cards(experimentId: string): CanvasCard[]
  card(id: string): CanvasCard | undefined
  /** Stores a card; throws when its experiment does not exist. */
  addCard(card: NewCard): CanvasCard
  /** Applies a change and answers the card; undefined, changing nothing, when there is none. */
  changeCard(id: string, change: CardChange): CanvasCard | undefined
  /** False when there was no such card. */
  removeCard(id: string): boolean
  /** Stores what the user picked on a card. */
  choose(id: string, choice: string): void
  /** Stores what the user wrote on a card, replacing the comment before. */
  comment(id: string, comment: string): void
}
