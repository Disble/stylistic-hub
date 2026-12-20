/** What the experiment page needs from its screen. */
export interface ExperimentPageProps {
  /** The experiment to show. */
  id: string
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
  /** The author asked for the experiment's canvas. */
  onOpenCanvas: () => void
  /** The author wants the recorded analysis the problem is in, or, with `true`, the screen of its suggestion. */
  onOpenAnalysis: (suggestion: boolean) => void
  /** The author opened the final report. */
  onOpenReport: () => void
  /** The author asked for every test of the experiment. */
  onOpenTests: () => void
}
