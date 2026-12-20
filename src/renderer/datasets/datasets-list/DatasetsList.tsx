import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { useCallback, useMemo, useState } from 'react'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { DatasetHeader } from '../dataset-header'
import { COLUMNS, DESCRIPTION, EMPTY, FOOT, TITLE, WAITING, useStyles } from './datasets-list.constants'
import { readPage, rowsOf, summaryLine } from './datasets-list.helpers'
import type { DatasetsListProps, DatasetsPage } from './datasets-list.types'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'

/** The Datasets list: every analysis the hub recorded, which ones can be opened, and why not for the others. */
export function DatasetsList({ onOpen }: DatasetsListProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const [page, setPage] = useState<DatasetsPage>()
  const load = useServerLoad(
    useCallback(() => readPage(), []),
    setPage
  )
  const rows = useMemo(() => (page ? rowsOf(page, onOpen) : []), [page, onOpen])
  if (load.waiting) return <ServerWaiting label={WAITING} />

  return (
    <div className={header.screen}>
      <DatasetHeader crumbs={[]} title={TITLE} description={DESCRIPTION} />
      {load.error && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{load.error}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {page && (
        <div className={styles.body}>
          {page.items.length === 0 ? (
            <div role="status" className={styles.empty}>
              <Text className={styles.emptyTitle}>{EMPTY.title}</Text>
              <Text>{EMPTY.hint}</Text>
            </div>
          ) : (
            <>
              <div className={styles.small}>{summaryLine(page)}</div>
              <ExploreTable label="Recorded analyses" columns={COLUMNS} rows={rows} sorted="date" />
              <p className={styles.small}>{FOOT}</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
