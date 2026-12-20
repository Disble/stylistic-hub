import { DecisionMark } from '../decision-mark'
import { FactList } from '../fact-list'
import { Quote } from '../marked-text'
import type { SuggestionFactsProps } from './suggestion-facts.types'

/** What a suggestion changes and what the author decided on it; a comment has no replacement, so none is listed. */
export function SuggestionFacts({ suggestion, last }: SuggestionFactsProps) {
  return (
    <FactList
      facts={[
        ['Original', <Quote>{suggestion.anchor}</Quote>],
        ...(suggestion.replacement === undefined
          ? []
          : ([
              ['Replacement', <Quote strong>{suggestion.replacement}</Quote>]
            ] as SuggestionFactsProps['last'][])),
        ['Your decision', <DecisionMark decision={suggestion.decision} />],
        last
      ]}
    />
  )
}
