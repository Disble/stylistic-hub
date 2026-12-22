/** What the start-at-login choice is made of. */
export interface StartAtLoginOptions {
  /** The JSON file that keeps the user's choice, under `userData`. */
  file: string
  /** Puts the hub in Windows startup, or takes it out (Electron's login item, in the background). */
  apply(openAtLogin: boolean): void
}

/** Whether the hub starts with Windows: the user's choice in Settings, applied only while Word needs the hub. */
export interface StartAtLogin {
  /** The user's choice; on until they turn it off. */
  get(): Promise<boolean>
  /** Saves the choice atomically and applies it at once when disabled; rejects without applying when it cannot be saved. */
  set(on: boolean): Promise<boolean>
  /** Whether Word needs the hub (the add-in is connected); the hub starts with Windows only while it does and the user wants it. */
  wordNeedsHub(needed: boolean): void
}
