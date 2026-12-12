import type { WordStep } from '../word-steps'

/** One setup step, its place among the steps, and the add action. */
export interface SetupStepItemProps {
  step: WordStep
  index: number
  current: number
  busy: 'connect' | 'disconnect' | undefined
  onAction: (kind: 'connect' | 'disconnect') => void
}
