/** The line over the cards of one test: where its row starts and what it says. */
export interface RowLabel {
  testId: string
  x: number
  y: number
  text: string
}

/** What the canvas screen needs. */
export interface CanvasScreenProps {
  /** The experiment whose canvas it shows. */
  id: string
  /** The breadcrumb led back to the list of experiments. */
  onList: () => void
  /** The author asked for the experiment's page. */
  onBack: () => void
  /** The author ended the session: the hub closed the experiment. */
  onFinished: () => void
}
