import { Tooltip } from '@fluentui/react-components'
import { ChartCard } from '../../chart-card'
import { ChartHeading } from '../../chart-heading'
import { ChartTooltip } from '../../metrics-chart'
import { DECISION_LEGEND, EMPTY_TEXT, useAuthorChartStyles } from '../author-charts.constants'
import { EmptyChart } from '../empty-chart'
import { CATEGORY_COLUMNS, CATEGORY_TEXT, LONGEST_BAR, useStyles } from './category-table.constants'
import { categoryLabel, categoryStack, decisionShares, segmentWidths } from './category-table.helpers'
import type { CategoryTableProps } from './category-table.types'

/** The categories of the suggestions, each with a stacked bar of what the author decided and the shares of it. */
export function CategoryTable({ categories }: CategoryTableProps) {
  const styles = useStyles()
  const author = useAuthorChartStyles()
  const largest = Math.max(...categories.map((category) => category.suggestions))
  const [category, suggestions, accepted, rejected] = CATEGORY_COLUMNS
  return (
    <section aria-label={CATEGORY_TEXT.title} className={author.section}>
      <ChartHeading title={CATEGORY_TEXT.title} caption={CATEGORY_TEXT.caption} />
      <ChartCard legend={DECISION_LEGEND}>
        {categories.length === 0 ? (
          <EmptyChart text={EMPTY_TEXT.categories} />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={`${styles.head} ${styles.name}`}>
                  {category}
                </th>
                <th scope="col" className={styles.head}>
                  {suggestions}
                </th>
                <th scope="col" className={`${styles.head} ${styles.number}`}>
                  {accepted}
                </th>
                <th scope="col" className={`${styles.head} ${styles.number}`}>
                  {rejected}
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.map((row) => {
                const shares = decisionShares(row)
                return (
                  <tr key={row.category}>
                    <td className={`${styles.cell} ${styles.category}`}>{row.category}</td>
                    <td className={styles.cell}>
                      <div className={styles.bars}>
                        <Tooltip
                          relationship="description"
                          withArrow
                          content={<ChartTooltip bar={categoryStack(row)} measure="count" />}
                        >
                          <div
                            role="img"
                            tabIndex={0}
                            aria-label={categoryLabel(row)}
                            className={styles.stack}
                            style={{ width: `${(row.suggestions / largest) * LONGEST_BAR}%` }}
                          >
                            {segmentWidths(row, row.suggestions).map((width, index) => (
                              <span
                                key={DECISION_LEGEND[index]?.name}
                                className={styles.segment}
                                style={{
                                  width: `${width}%`,
                                  backgroundColor: DECISION_LEGEND[index]?.color
                                }}
                              />
                            ))}
                          </div>
                        </Tooltip>
                        <span className={styles.count}>{row.suggestions}</span>
                      </div>
                    </td>
                    <td className={`${styles.cell} ${styles.number}`}>{shares.accepted}</td>
                    <td className={`${styles.cell} ${styles.number}`}>{shares.rejected}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </ChartCard>
    </section>
  )
}
