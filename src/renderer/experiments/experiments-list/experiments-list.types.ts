/** What the list needs from its screen. */
export interface ExperimentsListProps {
  /** The author opened an experiment. */
  onOpen: (experimentId: string) => void
}
