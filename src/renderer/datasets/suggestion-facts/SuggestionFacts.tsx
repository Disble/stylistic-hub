import { Details } from '../../ui/layout'
import { DecisionMark } from '../decision-mark'
import { Quote } from '../marked-text'
import type { SuggestionFactsProps } from './suggestion-facts.types'

/** What a suggestion changes and what the author decided on it; a comment has no replacement, so none is listed. */
export function SuggestionFacts({ suggestion, extra, last, gap = 10 }: SuggestionFactsProps) {
  return (
    <Details
      size="medium"
      gap={gap}
      items={[
        { term: 'Original', value: <Quote>{suggestion.anchor}</Quote> },
        ...(suggestion.replacement === undefined
          ? []
          : [{ term: 'Replacement', value: <Quote strong>{suggestion.replacement}</Quote> }]),
        { term: 'Your decision', value: <DecisionMark decision={suggestion.decision} /> },
        ...(extra ?? []).map(([term, value]) => ({ term, value })),
        { term: last[0], value: last[1] }
      ]}
    />
  )
}
