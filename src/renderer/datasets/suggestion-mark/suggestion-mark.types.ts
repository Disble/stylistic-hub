import type { PartSuggestion } from '../recorded-parts'

/** What a suggestion's mark needs. */
export interface SuggestionMarkProps {
  suggestion: PartSuggestion
  decisions: boolean
}
