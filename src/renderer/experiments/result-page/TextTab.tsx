import { MarkedLegend } from '../../datasets/marked-legend'
import { AnnotatedText } from '../../ui/annotated-text'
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
        <AnnotatedText
          part={before}
          title="Before"
          caption={`recorded analysis · ${before?.suggestions.length ?? 0} suggestions`}
          selectedId={view.test.watchedSuggestionId ?? undefined}
          decisions
        />
        <AnnotatedText
          part={now}
          title="Now"
          caption={`this replay · ${now?.suggestions.length ?? 0} suggestions`}
          decisions={false}
          className={styles.paneRight}
        />
      </div>
      <MarkedLegend />
    </div>
  )
}
