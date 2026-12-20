/** What the page needs to start tests: the call, which tests it has asked for, and why the last one failed. */
export interface StartTest {
  /** Asks the server to start a planned test, once; the page then reads the experiment again. */
  start: (testId: string) => void
  /** The tests asked for and not refused: their button stays pressed until the server says they run. */
  asked: ReadonlySet<string>
  /** Why the server refused the last start; undefined once another one is asked. */
  error: string | undefined
}
