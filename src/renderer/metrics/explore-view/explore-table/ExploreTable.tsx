import {
  Link,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  mergeClasses
} from '@fluentui/react-components'
import { useStyles } from './explore-table.constants'
import type { Cell, ColumnFlag, ExploreColumn, ExploreTableProps } from './explore-table.types'

/**
 * The table of one Explore list, inside the card of the mockup: a header whose sorted column is marked, and the rows
 * with their cells. What a cell holds is drawn here, so the three lists share one table.
 */
export function ExploreTable({ label, columns, rows, sorted, onSort }: ExploreTableProps) {
  const styles = useStyles()
  const draw = (cell: Cell) => {
    if (typeof cell === 'string') return cell
    if (cell.kind === 'link')
      return cell.onOpen ? (
        <Link as="button" onClick={cell.onOpen}>
          {cell.text}
        </Link>
      ) : (
        cell.text
      )
    if (cell.kind === 'change')
      return (
        <>
          <span className={styles.from}>{cell.from}</span> → <span className={styles.to}>{cell.to}</span>
        </>
      )
    return (
      <span className={styles.status}>
        <span
          aria-hidden="true"
          className={mergeClasses(styles.mark, cell.round && styles.round, styles[cell.tone])}
        />
        {cell.text}
      </span>
    )
  }
  const has = (column: ExploreColumn, flag: ColumnFlag) => column.flags.includes(flag)
  const edges = (index: number) =>
    mergeClasses(index === 0 && styles.first, index === columns.length - 1 && styles.last)

  return (
    <div className={styles.card}>
      <Table aria-label={label} className={styles.table}>
        <TableHeader>
          <TableRow className={styles.head}>
            {columns.map((column, index) => {
              const on = column.key === sorted
              const title = on ? `${column.label} ↓` : column.label
              const right = has(column, 'right') && styles.right
              return (
                <TableHeaderCell
                  key={column.key}
                  aria-sort={on ? 'descending' : undefined}
                  button={{ className: mergeClasses(styles.headBox, right) }}
                  className={mergeClasses(styles.headCell, right, edges(index))}
                  style={{ width: column.width }}
                >
                  {onSort && has(column, 'sortable') ? (
                    <button
                      type="button"
                      className={mergeClasses(styles.sort, on && styles.sorted)}
                      onClick={() => onSort(column.key)}
                    >
                      {title}
                    </button>
                  ) : (
                    <span className={on ? styles.sorted : undefined}>{title}</span>
                  )}
                </TableHeaderCell>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key} className={styles.row}>
              {row.cells.map((cell, index) => {
                const column = columns[index]!
                return (
                  <TableCell
                    key={column.key}
                    style={{ width: column.width }}
                    className={mergeClasses(
                      styles.cell,
                      has(column, 'right') && styles.right,
                      has(column, 'clip') && styles.clip,
                      edges(index)
                    )}
                  >
                    {draw(cell)}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
