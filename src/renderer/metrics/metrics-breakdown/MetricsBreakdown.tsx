import {
  Link,
  Tab,
  TabList,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  mergeClasses
} from '@fluentui/react-components'
import { useMemo, useState } from 'react'
import type { Dimension } from '../use-metrics'
import { buildLines, defaultSort, footnote, sortLines } from './metrics-breakdown.helpers'
import { COLUMNS, DIMENSIONS, useStyles } from './metrics-breakdown.constants'
import type { Figure, MetricsBreakdownProps } from './metrics-breakdown.types'

/**
 * The breakdown of the period: one dimension at a time as tabs, a table sorted by the column the author picks,
 * each figure with how it moved against the period before, and a note on how to read the dimension.
 */
export function MetricsBreakdown({
  breakdown,
  dimension,
  pending,
  range,
  against,
  onSelect,
  onOpen
}: MetricsBreakdownProps) {
  const styles = useStyles()
  const [sort, setSort] = useState(defaultSort(dimension))
  const lines = useMemo(
    () => (breakdown ? sortLines(buildLines(breakdown.dimension, breakdown.rows, range), sort) : []),
    [breakdown, sort, range]
  )
  const label = DIMENSIONS.find((entry) => entry.value === dimension)?.label
  const select = (next: Dimension) => {
    setSort(defaultSort(next))
    onSelect(next)
  }
  const figure = ({ value, change }: Figure) => (
    <>
      {value}
      {change && <span className={styles.change}>{change}</span>}
    </>
  )

  return (
    <section aria-label="Breakdown" className={styles.section}>
      <div>
        <h2 className={styles.title}>Breakdown</h2>
        <span className={styles.caption}>
          The same period, split one way at a time.
          {against && ` Under each figure, how it moved against the ${against}.`} Select a column to sort;
          open a row to see the cases behind it.
        </span>
      </div>
      <div className={styles.card}>
        <TabList
          aria-label="Split by"
          className={styles.tabs}
          selectedValue={dimension}
          onTabSelect={(_event, data) => select(data.value as Dimension)}
        >
          {DIMENSIONS.map((entry) => (
            <Tab key={entry.value} value={entry.value} className={styles.tab}>
              {entry.label}
            </Tab>
          ))}
        </TabList>
        <div className={styles.scroll}>
          <Table aria-label={`Breakdown by ${label?.toLowerCase()}`} className={styles.table}>
            <TableHeader>
              <TableRow className={styles.headRow}>
                <TableHeaderCell
                  className={styles.headName}
                  button={{ className: mergeClasses(styles.headBox, styles.headBoxName) }}
                >
                  {label}
                </TableHeaderCell>
                {COLUMNS.map((column, index) => (
                  <TableHeaderCell
                    key={column.key}
                    button={{ className: styles.headBox }}
                    aria-sort={column.key === sort ? 'descending' : undefined}
                    className={mergeClasses(styles.headCell, index === COLUMNS.length - 1 && styles.lastCell)}
                    style={{ width: column.width }}
                  >
                    <button
                      type="button"
                      className={mergeClasses(styles.sort, column.key === sort && styles.sorted)}
                      onClick={() => setSort(column.key)}
                    >
                      {column.label}
                      {column.key === sort && <span aria-hidden="true"> ↓</span>}
                    </button>
                  </TableHeaderCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((line) => (
                <TableRow key={line.key ?? ''} className={styles.row}>
                  <TableCell className={styles.nameCell}>
                    <Link as="button" onClick={() => onOpen(breakdown?.dimension ?? dimension, line.key)}>
                      {line.name}
                    </Link>
                    {line.note && <span className={styles.change}>{line.note}</span>}
                  </TableCell>
                  {COLUMNS.map((column, index) => (
                    <TableCell
                      key={column.key}
                      className={mergeClasses(styles.cell, index === COLUMNS.length - 1 && styles.lastCell)}
                      style={{ width: column.width }}
                    >
                      {figure(line[column.key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className={styles.footnote}>{footnote(dimension, pending)}</p>
      </div>
    </section>
  )
}
