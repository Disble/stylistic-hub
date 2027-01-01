/** Where the author's optional Exa key is kept. */
export interface ExaKeyOptions {
  /** The JSON file under the Hub's user data folder. */
  file: string
}

/** The author's optional Exa key: saved in its own file and read by the backend on each search. */
export interface ExaKey {
  /** Whether a key is saved; never the key itself. */
  saved(): Promise<boolean>
  /** Trims and saves the key atomically; rejects when it is blank or spans several lines. */
  save(key: string): Promise<void>
  /** Removes the saved key; removing one that is not there does nothing. */
  remove(): Promise<void>
}
