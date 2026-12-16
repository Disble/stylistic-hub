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
   * The modules the hub knows, from its sources (the last verified catalog, the installed components): what
   * each declares decides which one Word gets (`wordModuleFor`). One that cannot be read is left out.
   */
  wordModules?: () => Promise<WordCandidate[]>
  /**
   * The stable manifest of module `id`. With it, only the manifest of the module this Word's build gets is
   * registered: every Word module carries its own Office `<Id>`, so two registered ones would show two buttons.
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

/**
 * A module as a source declares it: a catalog entry or an installed `component.json` (both loose objects).
 * `provides.role` names what it is (`word-corrector`); `requires.word` is `{ from?, before? }`, the first Word
 * build it supports and the first it no longer supports (docs/addin-contract.md).
 */
export interface WordCandidate {
  id: string
  kind: string
  provides?: Record<string, unknown> | undefined
  requires?: Record<string, unknown> | undefined
}
