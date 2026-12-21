import { StatusMark } from '../status-mark'
import { useStyles } from './explore-table.constants'
import type { StatusCellViewProps } from './explore-table.types'

/** A status cell: its mark, in strong text when it asks, with the notes under it. */
export function StatusCellView({ cell }: StatusCellViewProps) {
  const styles = useStyles()
  const mark = <StatusMark text={cell.text} tone={cell.tone} round={cell.round} />
  if (!cell.strong && !cell.notes) return mark
  return (
    <div>
      <span className={cell.strong ? styles.strong : undefined}>{mark}</span>
      {cell.notes?.map((note) => (
        <div key={note} className={styles.note}>
          {note}
        </div>
      ))}
    </div>
  )
}
