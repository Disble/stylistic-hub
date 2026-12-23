/** What the Progress screen needs from the app. */
export interface ProgressScreenProps {
  /** The author asked for Metrics, for what the analyses cost. Absent while Metrics is switched off: no link then. */
  onOpenMetrics?: () => void
}
