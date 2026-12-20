import type { AnalysisRepository } from '../../ports/analysis-repository'
import type {
  Experiment,
  ExperimentRepository,
  ExperimentTest,
  PartRef
} from '../../ports/experiment-repository'
import type { ObservabilityReader, RecordedAnalysisDetail } from '../../ports/observability-reader'
import type { Replay, PromptEdit } from '../replay'

/** What the service needs. Its two readers are two records: the author's, and the one the tests write to. */
export interface ExperimentsServiceDeps {
  repository: ExperimentRepository
  /** The hub database's analyses: where a suggestion an experiment starts from was made. */
  analyses: Pick<AnalysisRepository, 'suggestion'>
  /** The author's record, read only: what the analyses did on their day. */
  reader: Pick<ObservabilityReader, 'analysis'>
  /** The tests' record, read only: what each test spent. */
  testsReader: Pick<ObservabilityReader, 'analysis'>
  /** Corrects a recorded part again, writing to the tests' record. */
  replay: Replay
}

/** An experiment to open. */
interface OpenInput {
  name: string
  /** A suggestion of the hub's analyses the experiment starts from; none when it starts from no suggestion. */
  suggestionId?: string | undefined
}

/** A test to plan. */
interface PlanInput {
  experimentId: string
  /** The recorded analysis to replay. */
  analysisId: string
  /** The parts to replay, or `'all'` for every part the record holds local steps for. */
  parts: PartRef[] | 'all'
  /** Changes to the prompts; without them the parts run the code as it is. */
  edits?: PromptEdit[] | undefined
  /** The recorded suggestion the test is about. */
  watchedSuggestionId?: string | undefined
}

/** An experiment with its tests, the newest last. */
interface ExperimentWithTests extends Experiment {
  tests: ExperimentTest[]
}

/**
 * Experiments and their tests. Every number a test reports comes from here: the estimate from the author's record,
 * the comparison from the replay, what the test spent from the tests' record.
 */
export interface ExperimentsService {
  /** Rejects when the hub has no such suggestion, or the record cannot place it in a part. */
  open(input: OpenInput): Promise<Experiment>
  /** Most recently changed first. */
  list(): Promise<Experiment[]>
  /** Rejects when there is no such experiment. */
  get(id: string): Promise<ExperimentWithTests>
  /** Stores a `planned` test with its estimate and launches nothing. Rejects for an experiment, an analysis or a part that is not there. */
  plan(input: PlanInput): Promise<ExperimentTest>
  /**
   * Starts a planned test and returns it `running` at once; the parts run in the background and the test ends
   * `done` or `failed`, with no retry. Rejects for a test that is not `planned`.
   */
  run(testId: string): Promise<ExperimentTest>
  /** Plans a new test with the definition of an earlier one and a fresh estimate. */
  repeat(testId: string): Promise<ExperimentTest>
  /**
   * Finishes an experiment: the user ends the session. Rejects with `not_found` for an experiment that is not there and
   * with `conflict` for one already closed. A closed experiment is still read as before, and still takes tests: closing
   * only marks it done.
   */
  close(id: string): Promise<ExperimentWithTests>
  /**
   * What the tests' record kept of one test, with the shape of any recorded analysis: the replayed steps and
   * suggestions, which no recorded analysis holds. Empty for a test that has not run. Rejects with `not_found` for a
   * test that is not there.
   */
  record(testId: string): Promise<RecordedAnalysisDetail>
}
