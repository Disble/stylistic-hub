/** The tones of a state pill. */
export type StateTone = 'success' | 'brand' | 'danger' | 'neutral'

/** What a state pill says and how it looks. */
export interface StatePillProps {
  text: string
  /** Green and red are filled dots, blue is half filled (under way), grey is a ring (not started). */
  tone: StateTone
}
