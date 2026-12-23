import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { MetricsHeader } from '../metrics-header'
import { useStyles } from './record-page.constants'
import type { RecordPageProps } from './record-page.types'

/**
 * A screen that reads the record, Metrics or Progress: the header band with its title and filters, why the read
 * failed when it did, then the screen's own content, all scrolling under the header.
 */
export function RecordPage({ failure, children, ...header }: RecordPageProps) {
  const styles = useStyles()
  return (
    <div className={styles.screen}>
      <MetricsHeader {...header} />
      {failure && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {children}
    </div>
  )
}
