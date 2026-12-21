import { Button, Input, Link, MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { Search16Regular } from '@fluentui/react-icons'
import { useMemo, useState } from 'react'
import { ButtonGroup } from '../../ui/button-group'
import { ServerWaiting } from '../../ui/server-waiting'
import { useHeaderStyles } from './header-styles'
import { ExploreFilters, LIST_FIELDS, chipsFor, chipsFromFilter } from './explore-filters'
import { LISTS, buildRows, type ExploreList } from './explore-lists'
import { ExploreTable, columnsOf } from './explore-table'
import { DESCRIPTION, EMPTY, WAITING, useListStyles, useStyles } from './explore-view.constants'
import { initialList, summaryLine } from './explore-view.helpers'
import type { ExploreViewProps } from './explore-view.types'
import { useDebounced, useExploreList, useFilterOptions, type ExploreSort } from './use-explore'

/**
 * The Explore view: one list of the record, seen as analyses, model calls or suggestions, narrowed by filter chips
 * and a search, with a line saying what matches. It opens on the filters of the breakdown row the author came from.
 */
export function ExploreView({ filter, list: opened, onBack, onOpenAnalysis }: ExploreViewProps) {
  const styles = useStyles()
  const listStyles = useListStyles()
  const header = useHeaderStyles()
  const [now] = useState(() => new Date())
  const [list, setList] = useState(() => opened ?? initialList(filter))
  const [chips, setChips] = useState(() =>
    chipsFromFilter(filter, LIST_FIELDS[opened ?? initialList(filter)])
  )
  const [text, setText] = useState('')
  const [sort, setSort] = useState<ExploreSort>('started')
  const search = useDebounced(text)
  const { options, error: optionsError } = useFilterOptions()
  const loaded = useExploreList(list, chips, search, sort)
  const failure = loaded.error ?? optionsError
  const definition = useMemo(() => LISTS.find((entry) => entry.value === list)!, [list])
  if (loaded.waiting && !failure) return <ServerWaiting label={WAITING} />

  // What was loaded last may belong to the list the author just left: it is not shown under the new columns.
  const page = loaded.page?.list === list ? loaded.page : undefined
  const sorted = list === 'requests' ? sort : definition.sorted
  const pick = (next: ExploreList) => {
    setList(next)
    setChips((current) => chipsFor(current, LIST_FIELDS[next]))
    setText('')
    setSort('started')
  }

  return (
    <div className={header.screen}>
      <header className={header.band}>
        <div className={header.heading}>
          <div className={header.crumbs}>
            <Link as="button" className={header.crumb} onClick={onBack}>
              Metrics
            </Link>{' '}
            <span aria-hidden="true">›</span> Explore
          </div>
          <h1 className={header.title}>Explore</h1>
          <p className={styles.description}>{DESCRIPTION}</p>
        </div>
        <div className={styles.control}>
          Show
          <ButtonGroup aria-label="Show" size="large" options={LISTS} value={list} onChange={pick} />
        </div>
      </header>
      {failure && (
        <div className={listStyles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      <div className={listStyles.body}>
        <ExploreFilters
          fields={LIST_FIELDS[list]}
          chips={chips}
          options={options}
          now={now}
          onChange={setChips}
        />
        {definition.search && (
          <Input
            className={styles.search}
            aria-label={definition.search}
            placeholder={definition.search}
            contentBefore={<Search16Regular className={styles.searchIcon} />}
            value={text}
            onChange={(_event, data) => setText(data.value)}
          />
        )}
        {page && <div className={listStyles.summary}>{summaryLine(page, loaded.totals)}</div>}
        {page && page.items.length === 0 && (
          <div role="status" className={listStyles.empty}>
            <Text className={listStyles.emptyTitle}>{EMPTY.title}</Text>
            <Text className={styles.hint}>{EMPTY.hint}</Text>
          </div>
        )}
        {page && page.items.length > 0 && (
          <>
            <ExploreTable
              label={definition.table}
              columns={columnsOf(definition.columns)}
              rows={buildRows(page, onOpenAnalysis)}
              sorted={sorted}
              onSort={list === 'requests' ? (key) => setSort(key as ExploreSort) : undefined}
            />
            <div className={styles.foot}>
              <span>
                {page.items.length} of {page.total}
              </span>
              {page.items.length < page.total && (
                <Button
                  appearance="outline"
                  className={styles.more}
                  disabled={loaded.loadingMore}
                  onClick={loaded.showMore}
                >
                  Show more
                </Button>
              )}
            </div>
          </>
        )}
        {loaded.moreError && (
          <MessageBar intent="error">
            <MessageBarBody>{loaded.moreError}</MessageBarBody>
          </MessageBar>
        )}
      </div>
    </div>
  )
}
