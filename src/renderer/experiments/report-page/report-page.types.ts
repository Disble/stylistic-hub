import type { ReactNode } from 'react'
import type { CanvasCard, ExperimentDetail } from '../../../shared/bridge'

/** What the results sections of an experiment need: the experiment, its canvas cards and where they lead. */
export interface ReportSectionsProps {
  detail: ExperimentDetail
  /** The cards of the canvas; undefined until they are read. */
  cards: CanvasCard[] | undefined
  /** Opens the result of a finished test: its only part, or the table of every part. */
  onOpenTest: (testId: string, part: number | 'all') => void
  /** Opens the list of every test of the experiment. */
  onOpenTests: () => void
  /** Actions beside the way into every test, such as closing the session. */
  actions?: ReactNode
}
