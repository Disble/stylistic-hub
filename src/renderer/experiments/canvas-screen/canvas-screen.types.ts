/** What the canvas screen needs. */
export interface CanvasScreenProps {
  /** The experiment whose canvas it shows. */
  id: string
  /** The breadcrumb led back to the list of experiments. */
  onList: () => void
  /** The author asked for the experiment's page. */
  onBack: () => void
}
