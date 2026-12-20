import { Button, Link } from '@fluentui/react-components'
import { StatePill } from '../../../ui/state-pill'
import { useStyles } from './explore-table.constants'
import { StatusCellView } from './StatusCellView'
import type { ExploreCellProps } from './explore-table.types'

/** What one cell of a table holds, drawn by its kind: text, a link, a change, a button, a pill, a note or a mark. */
export function ExploreCell({ cell }: ExploreCellProps) {
  const styles = useStyles()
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
  if (cell.kind === 'action')
    return (
      <Button
        className={styles.action}
        {...(cell.primary && { appearance: 'primary' as const })}
        onClick={cell.onOpen}
      >
        {cell.text}
      </Button>
    )
  if (cell.kind === 'pill') return <StatePill text={cell.text} tone={cell.tone} />
  if (cell.kind === 'note')
    return (
      <div>
        <span className={cell.strong ? styles.strong : undefined}>{cell.text}</span>
        {cell.note && <div className={styles.note}>{cell.note}</div>}
      </div>
    )
  if (cell.kind === 'muted') return <span className={styles.muted}>{cell.text}</span>
  return <StatusCellView cell={cell} />
}
