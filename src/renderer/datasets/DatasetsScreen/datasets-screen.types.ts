/** What the Datasets screen does when the hub opened an experiment from one of its suggestions. */
export interface DatasetsScreenProps {
  /** The hub opened the experiment; the screen that started it goes to its page. */
  onOpenExperiment?: ((experimentId: string) => void) | undefined
}

/** An analysis the author opened from the list: what the screens after it call it. */
export interface OpenedAnalysis {
  analysisId: string
  /** The document's name. */
  title: string
  /** When it started, to the minute: `Dec 17, 19:05`. */
  moment: string
  /** The day it started: `Dec 17`. */
  day: string
}
