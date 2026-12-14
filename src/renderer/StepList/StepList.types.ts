import type { ReactNode } from 'react'

/** One step of a setup checklist. */
export interface Step {
  label: string
  done: boolean
  /** A step that is not done: under way (a grey circle) or ended in an error (a red cross); orange when omitted. */
  state?: 'working' | 'failed' | undefined
  /** What follows the label on the same line: a state, a progress bar, an action. */
  detail?: ReactNode
}
