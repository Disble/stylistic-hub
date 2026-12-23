import type { PartSuggestion } from '../recorded-parts'

/** What the author decided on a suggestion, to say it. */
export interface DecisionMarkProps {
  decision: PartSuggestion['decision']
}
