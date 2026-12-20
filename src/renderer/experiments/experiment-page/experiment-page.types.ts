/** What the experiment page needs from its screen. */
export interface ExperimentPageProps {
  /** The experiment to show. */
  id: string
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
  /** The author asked for the experiment's canvas. */
  onOpenCanvas: () => void
}
