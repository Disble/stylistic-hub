import type { WordStatus } from '../../../shared/bridge'

/** The add-in's status and address, and the repair and remove actions. */
export interface DetailsAsideProps {
  status: WordStatus
  address: string
  busy: 'connect' | 'disconnect' | undefined
  onAction: (kind: 'connect' | 'disconnect') => void
}
