import type { StaticChecker, StaticFinding } from '../../ports/static-checker'

/** A static finding with the id the model refers to it by: `s1`, `s2`, ... in text order. */
export interface StaticCheckFinding extends StaticFinding {
  id: string
}

/** Which groups of checks are on: the Quick checks switches (workflow-canvas T7). */
interface StaticCheckGroups {
  /** LanguageTool's allowlisted spelling, accent and grammar rules. */
  spelling: boolean
  /** The echoes and cacophonies of `stylistic-lint`. */
  styleHabits: boolean
  /** The worn-out phrases of `stylistic-lint` (`STYLE_CLICHE`). */
  overusedPhrases: boolean
}

/** What the `static-check` step runs: LanguageTool, the echoes, and which groups are switched on. */
export interface StaticChecks {
  languageTool: StaticChecker
  echoes: StaticChecker
  /** Read on each part, so a switch takes effect on the next analysis. */
  groups(): Promise<StaticCheckGroups>
}
