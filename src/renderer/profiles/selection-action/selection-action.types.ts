/** What the "Ask Pi" action takes. */
export interface SelectionActionProps {
  /** Offsets from the top left corner of the editor, in px. */
  x: number
  y: number
  /** Called when the user chooses it. */
  onAsk: () => void
}
