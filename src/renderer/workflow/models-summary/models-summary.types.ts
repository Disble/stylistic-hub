/** The display names of the models the AI steps run with, once each, and where to change them. */
export interface ModelsSummaryProps {
  names: string[]
  /** Goes to the AI provider screen, where the model of every step is chosen. */
  onOpenProvider(): void
}

/** What the summary says: a title, a line under it and the action. */
export interface SummaryCopy {
  title: string
  text: string
  action: string
}
