import { AcceptedPerWeek } from './accepted-per-week'
import { useAuthorChartStyles } from './author-charts.constants'
import type { AuthorChartsProps } from './author-charts.types'
import { CategoryTable } from './category-table'
import { SuggestionsPerWords } from './suggestions-per-words'

/** What became of the suggestions: how many the author accepted each week, how many an analysis makes per 1,000 words, and per category. */
export function AuthorCharts({ author, against }: AuthorChartsProps) {
  const styles = useAuthorChartStyles()
  const { headline, previous } = author
  return (
    <div className={styles.author}>
      <div className={styles.pair}>
        <AcceptedPerWeek weeks={author.weeks} headline={headline} previous={previous} against={against} />
        <SuggestionsPerWords
          analyses={author.analyses}
          headline={headline}
          previous={previous}
          against={against}
        />
      </div>
      <CategoryTable categories={author.categories} />
    </div>
  )
}
