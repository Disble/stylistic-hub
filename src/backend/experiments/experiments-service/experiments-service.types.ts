import type { AnalysisRepository } from '../../ports/analysis-repository'
import type {
  Experiment,
  ExperimentRepository,
  ExperimentTest,
  PartRef
} from '../../ports/experiment-repository'
import type { ObservabilityReader, RecordedAnalysisDetail } from '../../ports/observability-reader'
import type { Replay, TestEdit, TextEdit } from '../replay'

/** What the service needs. Its two readers are two records: the author's, and the one the tests write to. */
export interface ExperimentsServiceDeps {
  repository: ExperimentRepository
  /** The hub database's analyses: where a suggestion an experiment starts from was made. */
  analyses: Pick<AnalysisRepository, 'suggestion'>
  /** The author's record, read only: what the analyses did on their day, and one step by its id. */
  reader: Pick<ObservabilityReader, 'analysis' | 'span'>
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
  /** What the agent wants to find out; none when it does not say yet. */
  question?: string | undefined
}

/** The question to set on an experiment. */
interface QuestionInput {
  experimentId: string
  /** What the agent wants to find out; it replaces the question before. */
  question: string
}

/** A test to plan: either parts of a recorded analysis, or one recorded model step. */
export type PlanInput = PartPlanInput | SpanPlanInput

/** A test of parts of a recorded analysis. */
export interface PartPlanInput {
  experimentId: string
  /** The recorded analysis to replay. */
  analysisId: string
  /** The parts to replay, or `'all'` for every part the record holds local steps for. */
  parts: PartRef[] | 'all'
  /** Changes to the prompts, under the pass each edits; without them the parts run the code as it is. */
  edits?: TestEdit[] | undefined
  /** The recorded suggestion the test is about. */
  watchedSuggestionId?: string | undefined
  /** What the agent expects the test to show. */
  expects?: string | undefined
  spanId?: undefined
}

/** A test of one recorded model step, sent again with its own recorded system text and prompt. */
export interface SpanPlanInput {
  experimentId: string
  /** The exact recorded model request, as the observability requests list names it. */
  spanId: string
  /** Changes to its system text and prompt; without them it is sent as it was. */
  edits?: TextEdit[] | undefined
  /** What the agent expects the test to show. */
  expects?: string | undefined
  analysisId?: undefined
  parts?: undefined
  watchedSuggestionId?: undefined
}

/** One of the three long texts a recorded step keeps: its system prompt, the prompt sent, or the answer submitted. */
type StepText = 'system' | 'input' | 'output'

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
  /**
   * Sets what the agent wants to find out on an experiment, also one the hub opened, and answers it. Spends nothing and
   * touches no test. Rejects with `not_found`, changing nothing, for an experiment that is not there.
   */
  setQuestion(input: QuestionInput): Promise<Experiment>
  /**
   * Stores a `planned` test with its estimate and launches nothing. Rejects for an experiment, an analysis, a part or a
   * recorded step that is not there, or a recorded step that cannot be sent again.
   */
  plan(input: PlanInput): Promise<ExperimentTest>
  /**
   * Starts a planned test and returns it `running` at once; the parts run in the background and the test ends
   * `done` or `failed`, with no retry. Rejects for a test that is not `planned`.
   */
  run(testId: string): Promise<ExperimentTest>
  /** Plans a new test with the definition of an earlier one, its expectation included, and a fresh estimate. */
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
  /**
   * The recorded `system`, `input` or `output` text of one recorded model step that belongs to no analysis, read by its
   * own id alone and as the record kept it. The step must be one a test can send again (`profile-update`, `feedback` or
   * text-only `profile-chat`, with the recorded text and answer); it rejects, spending nothing, for a step that belongs
   * to an analysis (read that one with its analysis and step ids), an unknown step, another kind of step, a failed
   * request, a request without its text or answer, one that carried pictures the record does not keep, or a
   * `profile-chat` recorded before the record kept whether it did. Reading a text does not mean the step can be sent
   * again.
   */
  recordedStepText(spanId: string, text: StepText): Promise<string>
}
