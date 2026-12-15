import type { LocalModel } from '../../../shared/bridge'

/** The connected model server whose state is shown. */
export interface LocalServerStatusProps {
  local: LocalModel
}

/** The answer of the last check of the server: the reason it does not respond, if it does not. */
export interface LocalCheck {
  problem: string | undefined
}
