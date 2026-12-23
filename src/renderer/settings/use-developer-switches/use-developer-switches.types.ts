import type { DeveloperSwitches } from '../../../shared/bridge'

/** The developer switches as the hub holds them. */
export interface DeveloperState {
  /** The switches; both off until the server has answered. */
  switches: DeveloperSwitches
  /** True while nothing was loaded and the server has not failed: the screen shows its waiting state. */
  waiting: boolean
  /** True while a change is being saved. */
  saving: boolean
  /** Why the last load or save failed. */
  error: string | undefined
  /** Turns one switch on or off and saves it; a save that fails puts the switch back. */
  toggle(name: keyof DeveloperSwitches, on: boolean): Promise<void>
}
