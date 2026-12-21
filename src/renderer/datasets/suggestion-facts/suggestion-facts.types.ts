import type { ReactNode } from 'react'
import type { PartSuggestion } from '../recorded-parts'

/** What the facts of a suggestion need: the suggestion and the fact each screen ends them with. */
export interface SuggestionFactsProps {
  suggestion: PartSuggestion
  /** Facts between the author's decision and the last one, as the problem of an experiment lists them. */
  extra?: [name: string, value: ReactNode][]
  /** The last fact: who made the suggestion on one screen, why the model gave it on the other. */
  last: [name: string, value: ReactNode]
  /** The space between two facts in pixels; 10 as the suggestion screens draw them. */
  gap?: number
}
