import type { StaticChecker, StaticFinding } from '../../ports/static-checker'

/** A static finding with the id the model refers to it by: `s1`, `s2`, ... in text order. */
export interface StaticCheckFinding extends StaticFinding {
  id: string
}

/** Which optional groups of checks are on. */
interface StaticCheckGroups {
  /** The echoes and cacophonies of `stylistic-lint`. */
  echoes: boolean
}

/** What the `static-check` step runs: LanguageTool, the echoes, and which groups are switched on. */
export interface StaticChecks {
  languageTool: StaticChecker
  echoes: StaticChecker
  /** Read on each part, so a switch takes effect on the next analysis. */
  groups(): Promise<StaticCheckGroups>
}
