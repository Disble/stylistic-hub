/** Where a screen of an experiment can send the author: one handler per screen, each taking what that screen needs. */
export interface ExperimentNav {
  /** The list of experiments. */
  list: () => void
  /** The page of an experiment, with its three steps. */
  page: (experimentId: string) => void
  /** The final report of a closed experiment. */
  report: (experimentId: string) => void
  /** Every test of an experiment. */
  tests: (experimentId: string) => void
  /** The result of a test: one of its parts, by its place in the test, or the whole analysis. */
  result: (experimentId: string, testId: string, part: number | 'all') => void
}
