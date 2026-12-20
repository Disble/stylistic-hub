import { MarkedLegend } from '../../datasets/marked-legend'
import { MarkedText } from '../../datasets/marked-text'
import { paragraphsOf } from '../../datasets/recorded-parts'
import { useStyles } from './result-page.constants'
import { partIn } from './result-page.helpers'
import type { PartTabProps } from './result-page.types'

/**
 * The text of one part before and now, side by side: the recorded analysis with what the author decided on each
 * suggestion and the watched one outlined, and the replay's suggestions in the same text.
 */
export function TextTab({ view, result }: PartTabProps) {
  const styles = useStyles()
  const before = partIn(view.recorded, result)
  const now = partIn(view.replay, result)
  return (
    <div className={styles.body}>
      <div className={styles.panes}>
        <section aria-label="Before" className={styles.pane}>
          <div className={styles.paneHead}>
            <span className={styles.paneName}>Before</span> recorded analysis ·{' '}
            {before?.suggestions.length ?? 0} suggestions
          </div>
          <div className={styles.paneText}>
            {before &&
              paragraphsOf(before).map((paragraph, index) => (
                <MarkedText
                  key={index}
                  paragraph={paragraph}
                  selectedId={view.test.watchedSuggestionId ?? undefined}
                  decisions
                />
              ))}
          </div>
        </section>
        <section aria-label="Now" className={`${styles.pane} ${styles.paneRight}`}>
          <div className={styles.paneHead}>
            <span className={styles.paneName}>Now</span> this replay · {now?.suggestions.length ?? 0}{' '}
            suggestions
          </div>
          <div className={styles.paneText}>
            {now &&
              paragraphsOf(now).map((paragraph, index) => (
                <MarkedText key={index} paragraph={paragraph} decisions={false} />
              ))}
          </div>
        </section>
      </div>
      <MarkedLegend />
    </div>
  )
}
