/** Where the built add-in is and the token its task pane must send. */
export interface AddinRoutesOptions {
  /** stylistic-addon's webpack output (`dist/`). */
  dir: string
  token: string
  /** The path these routes are mounted under (`/m/<id>` for a module); the root when absent. */
  mount?: string
}
