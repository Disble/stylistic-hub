import type { HubUpdateStatus } from '../../../shared/bridge'

/** The hub's update status and the runner of the card's actions. */
export interface HubUpdateProps {
  update: HubUpdateStatus
  run: (action: () => Promise<void>) => void
}
