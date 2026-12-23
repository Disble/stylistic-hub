import type {
  ExperimentDetail,
  ExperimentPartResult,
  ExperimentTest,
  ObservabilityAnalysisDetail
} from '../../../shared/bridge'
import type { ReactNode } from 'react'
import type { ExperimentNav } from '../experiment-nav'
import type { Verdict } from '../test-verdict'

/** What the result screens of a test need: which test and which part, or the whole analysis, and where to go. */
export interface ResultPageProps {
  experimentId: string
  testId: string
  /** The part to show, by its place in the test, or `'all'` for the table of every part. */
  part: number | 'all'
  nav: ExperimentNav
}

/** A finished test with the two analyses it is read against and its experiment's name. */
export interface TestView {
  test: ExperimentTest
  /** The test's place among the experiment's tests, from 1. */
  number: number
  recorded: ObservabilityAnalysisDetail
  replay: ObservabilityAnalysisDetail
}

/** What the tabs of one part need: the test, the part's result and the analyses. */
export interface PartTabProps {
  view: TestView
  result: ExperimentPartResult
}

/** What the verdict box needs: the verdict, and what backs it. */
export interface VerdictBoxProps {
  verdict: Verdict
  children?: ReactNode
}

/** What the record kept of one side of a replayed step: the model, tier and prompt version it ran with. */
export type SpanProvenance = NonNullable<
  NonNullable<ExperimentTest['result']>['span']
>['provenance']['recorded']

/** What the result of a test of one recorded step needs: its experiment, the test and where to go. */
export interface SpanResultProps {
  experiment: ExperimentDetail
  test: ExperimentTest
  nav: ExperimentNav
}

/** What a finished test's screens need: its experiment, the test and where to go. */
export interface TestResultProps {
  experiment: ExperimentDetail
  test: ExperimentTest
  part: number | 'all'
  nav: ExperimentNav
}

/** The key of one tab of a part's result. */
export type TabKey = 'result' | 'text' | 'step'

/** The saved record the Step detail tab is showing: the replay the test recorded, or the analysis it replayed. */
export type StepSource = 'replay' | 'recorded'

/** What the tabs of one part need besides the part: the tab the author is on and how to change it. */
export interface PartTabsProps extends PartTabProps {
  tab: TabKey
  onTab: (tab: TabKey) => void
}

/** What the screen of an unreadable test needs: its experiment, the way back and the reason. */
export interface MissingRecordProps {
  experiment: ExperimentDetail
  nav: ExperimentNav
  error: string | undefined
}

/** What the trail of a result screen is built from. */
export interface TrailInput {
  experiment: ExperimentDetail
  test: ExperimentTest
  nav: ExperimentNav
  number: number
  /** The part's label, absent on the whole-analysis table. */
  label: string | undefined
  /** Whether the test ran several parts, so its crumb leads to the table of them. */
  several: boolean
  tab: TabKey
  setTab: (tab: TabKey) => void
}

/** One step of the trail above a screen: its words, and where it leads when it leads somewhere. */
export interface TrailStep {
  label: string
  onOpen?: () => void
}
