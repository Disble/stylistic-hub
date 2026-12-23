import { useCallback, useMemo, useState } from 'react'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { useServerLoad } from '../../server-ready'
import { ListScreen } from '../list-screen'
import { COLUMNS, DESCRIPTION, EMPTY, FOOT, TITLE } from './datasets-list.constants'
import { readPage, rowsOf, summaryLine } from './datasets-list.helpers'
import type { DatasetsListProps, DatasetsPage } from './datasets-list.types'

/** The Datasets list: every analysis the hub recorded, which ones can be opened, and why not for the others. */
export function DatasetsList({ onOpen }: DatasetsListProps) {
  const [page, setPage] = useState<DatasetsPage>()
  const load = useServerLoad(
    useCallback(() => readPage(), []),
    setPage
  )
  const rows = useMemo(() => (page ? rowsOf(page, onOpen) : []), [page, onOpen])

  return (
    <ListScreen
      title={TITLE}
      description={DESCRIPTION}
      load={load}
      loaded={page !== undefined}
      isEmpty={page?.items.length === 0}
      empty={EMPTY}
      summary={page ? summaryLine(page) : ''}
      foot={FOOT}
    >
      <ExploreTable label="Recorded analyses" columns={COLUMNS} rows={rows} sorted="date" />
    </ListScreen>
  )
}
