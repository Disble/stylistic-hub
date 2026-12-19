import { Link } from '@fluentui/react-components'
import { formatCount } from '../format'
import { CARDS, useStyles } from './explore-cards.constants'
import type { ExploreCardsProps } from './explore-cards.types'

/**
 * Three cards under the Metrics header, each counting what the period and document hold (analyses, model calls,
 * suggestions) and opening Explore on that list with the same period and document.
 */
export function ExploreCards({ counts, filter, onOpen }: ExploreCardsProps) {
  const styles = useStyles()
  return (
    <div className={styles.row}>
      {CARDS.map(({ list, one, many, link }) => {
        const noun = `${counts[list] === 1 ? one : many} in this period`
        return (
          <div key={list} role="group" aria-label={noun} className={styles.card}>
            <div>
              <span className={styles.figure}>{formatCount(counts[list])}</span>
              <span className={styles.noun}>{noun}</span>
            </div>
            <Link as="button" className={styles.link} onClick={() => onOpen(filter, list)}>
              {link} <span aria-hidden="true">›</span>
            </Link>
          </div>
        )
      })}
    </div>
  )
}
