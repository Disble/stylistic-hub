import { useCallback, useState } from 'react'
import type { ExperimentSummary } from '../../../shared/bridge'
import { ListScreen } from '../../datasets/list-screen'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { useServerLoad } from '../../server-ready'
import { COLUMNS, TEXT } from './experiments-list.constants'
import { rowsOf, summaryLine } from './experiments-list.helpers'
import type { ExperimentsListProps } from './experiments-list.types'

/** The Experiments list: every experiment the agent opened, where each stands, and the button that opens it. */
export function ExperimentsList({ onOpen }: ExperimentsListProps) {
  const [list, setList] = useState<ExperimentSummary[]>()
  const load = useServerLoad(
    useCallback(() => window.hub.experiments.list(), []),
    setList
  )

  return (
    <ListScreen
      title={TEXT.title}
      description={TEXT.description}
      load={load}
      loaded={list !== undefined}
      isEmpty={list?.length === 0}
      empty={TEXT.empty}
      summary={list ? summaryLine(list) : ''}
      foot={TEXT.foot}
    >
      <ExploreTable label="Experiments" columns={COLUMNS} rows={list ? rowsOf(list, onOpen) : []} sorted="" />
    </ListScreen>
  )
}
