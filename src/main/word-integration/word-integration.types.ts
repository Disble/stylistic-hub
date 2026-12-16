/** Runs a Windows command and reports its exit code and output; it never throws on failure. */
export type RunCommand = (command: string, args: string[]) => Promise<{ code: number; stdout: string }>

/** What the integration works on. */
export interface WordIntegrationOptions {
  run?: RunCommand
  /** The local CA the backend wrote (`certs/ca.pem`). */
  caFile: string
  /**
   * The legacy bundled manifest path. The installer ships no add-in, so this file is normally absent: it is
   * never registered from, only recognized so a registration an earlier hub left behind can be removed.
   * It still exists in development when `bun run addin:bundle` produced `resources/addin/`.
   */
  manifestFile: string
  /**
   * The stable manifests (`components/<id>/manifest.xml`) of the installed modules served now
   * (odd/tasks/module-library.md S4): Word gets these instead of the bundled manifest. None: the bundled add-in.
   */
  moduleManifests?: () => string[]
  /**
   * The stable manifest of module `id`. With it, a Word module that is not the one this Word's build gets
   * (word-integration.helpers.ts) is left out of Word: the two Word modules share one Office `<Id>`.
   */
  manifestOf?: (id: string) => string
  /** The components directory: a registration of a manifest under it that is no longer served is removed. */
  componentsRoot?: string
}

/** One value of Office's sideload list. */
export interface Listed {
  name: string
  path: string
}
