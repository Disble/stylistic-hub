/** `STYLISTIC_MODULES`: each served module's directory and the API scopes its token may call. */
export type ModuleSet = Record<string, { dir: string; scopes: string[]; kind?: 'obsidian-plugin' }>

/** What the switch tells the Obsidian vault installer (src/main/obsidian-plugin). */
export interface ModulePlugins {
  /** The current version of module `id` is installed: give every vault it is installed in its files and token. */
  sync(id: string): Promise<unknown>
  /** Module `id` was uninstalled: remove it from every vault it was installed in. */
  remove(id: string): Promise<unknown>
}

/** What the switch needs from the backend process. */
export interface ModuleBackend {
  /** The `STYLISTIC_MODULES` value of the next start; undefined leaves the variable out. */
  setModules(value: string | undefined): void
  /** Stops the backend and starts it again; not counted as a crash. */
  restart(): void
}
