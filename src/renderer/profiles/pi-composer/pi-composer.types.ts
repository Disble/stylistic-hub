import type { PiQuote } from '../use-pi-thread'

/** What the composer takes. */
export interface PiComposerProps {
  disabled: boolean
  /** The part of the profile the next message is about; shown above the message box. */
  quote: PiQuote | undefined
  onRemoveQuote: () => void
  onSend: (request: string) => void
}
