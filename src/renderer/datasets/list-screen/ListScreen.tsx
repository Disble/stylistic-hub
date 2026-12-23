import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { useListStyles } from '../../metrics/explore-view/explore-view.constants'
import { DatasetHeader } from '../dataset-header'
import { ServerWaiting } from '../../ui/server-waiting'
import { WAITING } from './list-screen.constants'
import type { ListScreenProps } from './list-screen.types'

/**
 * A screen that lists records in a table, as Datasets and Experiments do: the band, the notice of a failed read, and
 * under it the line over the table, the table and the line under it, or what to say when the list is empty.
 */
export function ListScreen(props: ListScreenProps) {
  const { load, loaded, isEmpty, empty, children } = props
  const styles = useListStyles()
  const header = useHeaderStyles()
  if (load.waiting) return <ServerWaiting label={WAITING} />
  return (
    <div className={header.screen}>
      <DatasetHeader crumbs={[]} title={props.title} description={props.description} />
      {load.error && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{load.error}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {loaded && (
        <div className={styles.body}>
          {isEmpty ? (
            <div role="status" className={styles.empty}>
              <Text className={styles.emptyTitle}>{empty.title}</Text>
              <Text>{empty.hint}</Text>
            </div>
          ) : (
            <>
              <div className={styles.summary}>{props.summary}</div>
              {children}
              <p className={styles.summary}>{props.foot}</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
