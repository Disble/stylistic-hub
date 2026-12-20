import type { ReactNode } from 'react'
import type { PartSuggestion } from '../recorded-parts'

/** What the facts of a suggestion need: the suggestion and the fact each screen ends them with. */
export interface SuggestionFactsProps {
  suggestion: PartSuggestion
  /** The last fact: who made the suggestion on one screen, why the model gave it on the other. */
  last: [name: string, value: ReactNode]
}
