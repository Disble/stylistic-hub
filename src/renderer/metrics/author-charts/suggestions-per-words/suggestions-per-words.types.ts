import type { ObservabilityAuthor } from '../../../../shared/bridge'
import type { HeadlineProps } from '../author-charts.types'

/** One analysis of the record, as the chart draws it. */
export type AuthorAnalysis = ObservabilityAuthor['analyses'][number]

/** What the line chart needs: the analyses, and the figure of the period and of the one before. */
export interface SuggestionsPerWordsProps extends HeadlineProps {
  analyses: AuthorAnalysis[]
}
