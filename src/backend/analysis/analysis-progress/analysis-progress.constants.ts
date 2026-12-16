import type { AnalysisProgress, AnalysisSection } from '../analysis'

/** Passes from the least to the most advanced. */
export const PASS_ORDER: readonly AnalysisProgress['pass'][] = ['static-check', 'instructions', 'correction']

/** Sections from the least to the most advanced. */
export const SECTION_ORDER: readonly AnalysisSection[] = ['reading', 'writing', 'checking']
