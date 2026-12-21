import type { StateTone } from '../../../ui/state-pill'

/** A cell that opens something: the first cell of a row. Without `onOpen` it is plain text. */
export interface LinkCell {
  kind: 'link'
  text: string
  onOpen?: () => void
}

/** A cell that says where something stands, as a colored mark and a word. */
interface StatusCell {
  kind: 'status'
  text: string
  /** The color of the mark. */
  tone: 'success' | 'danger' | 'warning' | 'brand' | 'neutral'
  /** A circle for what went well, a square for anything else, so the mark does not rely on color alone. */
  round: boolean
  /** Short lines under the word that say why, in small type. */
  notes?: string[]
  /** The word in semibold, for a status that needs the author's eye. */
  strong?: boolean
}

/** A cell that does something to its row: a button with `text`, the filled one when it is `primary`. */
interface ActionCell {
  kind: 'action'
  text: string
  onOpen: () => void
  primary?: boolean
}

/** A cell that says where something stands as a pill: a dot and a word. */
interface PillCell {
  kind: 'pill'
  text: string
  tone: StateTone
}

/** A text, in semibold when `strong`, with a line in small type under it. */
interface NoteCell {
  kind: 'note'
  text: string
  note?: string
  strong?: boolean
}

/** A cell of a row that is set aside: its text in the quieter color. */
interface MutedCell {
  kind: 'muted'
  text: string
}

/** A cell that shows what a suggestion changes: the original struck through, an arrow, the replacement. */
export interface ChangeCell {
  kind: 'change'
  from: string
  to: string
}

/** What a cell holds: text, or one of the shapes above. */
export type Cell = string | LinkCell | StatusCell | ChangeCell | ActionCell | MutedCell | PillCell | NoteCell

/** What a column can be besides plain text on the left: figures on the right, long text cut short, sortable, or a title only assistive technology reads. */
export type ColumnFlag = 'right' | 'clip' | 'sortable' | 'hidden'

/** One column of a table: its key, its title, its share of the table's width (such as `13%`), and what it can be. */
export interface ExploreColumn {
  key: string
  label: string
  width: string
  flags: ColumnFlag[]
}

/** One row of a table, ready to draw. */
export interface ExploreRow {
  key: string
  /** One cell per column, in the columns' order. */
  cells: Cell[]
}

/** What the table needs from its list. */
export interface ExploreTableProps {
  /** Names the table for assistive technology. */
  label: string
  columns: ExploreColumn[]
  rows: ExploreRow[]
  /** The key of the column the rows are sorted by, largest first. */
  sorted: string
  /** The author picked a sortable column; absent when no column of this table can be sorted. */
  onSort?: ((key: string) => void) | undefined
  /** The table sits inside a card of its own, so it draws no card around itself. */
  inCard?: boolean
}

/** What one cell needs: its content. */
export interface ExploreCellProps {
  cell: Cell
}

/** What a status cell needs: its content. */
export interface StatusCellViewProps {
  cell: StatusCell
}
