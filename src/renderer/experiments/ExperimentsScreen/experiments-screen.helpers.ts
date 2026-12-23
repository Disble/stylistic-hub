import type { ExperimentDetail, ExperimentProblem } from '../../../shared/bridge'

/**
 * Where the Datasets screens open from an experiment: its problem, or the first part of the test `testId` replays, with
 * the suggestion the test watches selected when it has one. Nothing when the experiment has neither.
 */
export function targetOf(
  detail: ExperimentDetail,
  testId: string | undefined
): ExperimentProblem | undefined {
  const test = detail.tests.find(({ id }) => id === testId)
  const [first] = test?.parts ?? []
  if (!test || !first) return detail.problem ?? undefined
  return {
    analysisId: test.analysisId,
    chunkId: first.chunkId,
    part: first.part,
    suggestionId: test.watchedSuggestionId ?? ''
  }
}
