/** Whether the hub starts with Windows, as the main process keeps it. */
export interface StartAtLoginState {
  /** The choice; on until the main process has answered, as for a new install. */
  on: boolean
  /** True while a change is being saved. */
  saving: boolean
  /** Why the last load or save failed. */
  error: string | undefined
  /** Turns it on or off and saves it; a save that fails puts it back. */
  toggle(on: boolean): Promise<void>
}
