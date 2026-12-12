/** What the idle panel takes. */
export interface PiIdleProps {
  /** The document has no stored profile: Pi is asked to draft the first rules. */
  fresh: boolean
  busy: boolean
  onSend: (request: string) => void
}
