import type { ColumnFlag, ExploreColumn } from './explore-table.types'

/** The columns of a table from one line each: key, title, share of the width, then the flags the column has. */
export function columnsOf(
  specs: [key: string, label: string, width: string, ...flags: ColumnFlag[]][]
): ExploreColumn[] {
  return specs.map(([key, label, width, ...flags]) => ({ key, label, width, flags }))
}
