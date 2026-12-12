import type { WordStatus } from '../../../shared/bridge'
import type { WordStep } from '../word-steps'

/** The add-in's status, its setup steps and the add, repair and remove actions. */
export interface WordSetupProps {
  status: WordStatus
  steps: WordStep[]
  current: number
  address: string
  busy: 'connect' | 'disconnect' | undefined
  onAction: (kind: 'connect' | 'disconnect') => void
}
