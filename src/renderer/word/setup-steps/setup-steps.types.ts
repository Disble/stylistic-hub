import type { WordStep } from '../word-steps'

/** The setup steps, which one is current, and the add action. */
export interface SetupStepsProps {
  steps: WordStep[]
  current: number
  busy: 'connect' | 'disconnect' | undefined
  onAction: (kind: 'connect' | 'disconnect') => void
}
