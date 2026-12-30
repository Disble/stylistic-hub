/** The author's optional Exa key as the Settings screen keeps it: only whether one is saved, never the key. */
export interface ExaKeyState {
  /** Whether a key is saved; false until the main process says otherwise. */
  saved: boolean
  /** True while the field replaces a saved key. */
  replacing: boolean
  /** True while a key is being saved. */
  saving: boolean
  /** True while the saved key is being removed. */
  removing: boolean
  /** Why the last load, save or removal failed. */
  error: string | undefined
  /** Saves the key; resolves true when it was saved, false when it failed. */
  save(key: string): Promise<boolean>
  /** Removes the saved key. */
  remove(): Promise<void>
  /** Opens the field to replace the saved key. */
  beginReplace(): void
  /** Closes the field without replacing the saved key. */
  cancelReplace(): void
}
