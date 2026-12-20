import type { Comparison } from '../../experiments/comparison'
import type { PromptEdit, ReplayResult } from '../../experiments/replay'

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

/** What a finished test came to: each part, and what the test spent in all. */
export interface TestResult extends Usage {
  parts: PartResult[]
}

/** A replay of some parts of a recorded analysis, with the change it tries, kept to run or repeat later. */
export interface ExperimentTest {
  id: string
  experimentId: string
  /** The recorded analysis it replays. */
  analysisId: string
  parts: PartRef[]
  edits: PromptEdit[]
  /** The recorded suggestion the test is about; null when none. */
  watchedSuggestionId: string | null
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
}

/** A new test, which starts `planned`. */
export type NewTest = Pick<
  ExperimentTest,
  'id' | 'experimentId' | 'analysisId' | 'parts' | 'edits' | 'watchedSuggestionId' | 'estimate'
>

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
  /** Moves a `planned` test to `running`; false, changing nothing, for a test in any other state. */
  start(id: string): boolean
  /** Stores the result of a `running` test and marks it `done`. */
  finish(id: string, result: TestResult): void
  /** Marks a `running` test `failed` with the reason. */
  fail(id: string, error: string): void
}
