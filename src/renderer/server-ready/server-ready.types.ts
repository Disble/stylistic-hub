/** Where a load from the local server stands. */
export interface ServerLoad {
  /** The server is not running yet or does not answer, and nothing was loaded: show a calm waiting state. */
  waiting: boolean
  /** Why the last load failed, when the server answered with a failure. */
  error: string | undefined
  /** Loads again now. */
  retry: () => void
}
