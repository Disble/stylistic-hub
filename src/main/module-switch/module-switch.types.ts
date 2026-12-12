/** `STYLISTIC_MODULES`: each served module's directory and the API scopes its token may call. */
export type ModuleSet = Record<string, { dir: string; scopes: string[] }>

/** What the switch needs from the backend process. */
export interface ModuleBackend {
  /** The `STYLISTIC_MODULES` value of the next start; undefined leaves the variable out. */
  setModules(value: string | undefined): void
  /** Stops the backend and starts it again; not counted as a crash. */
  restart(): void
}
