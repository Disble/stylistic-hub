import type { ReactNode } from 'react'

/** What a screen that lists records says when it has none. */
interface ListEmpty {
  title: string
  hint: string
}

/** What a list screen shows: its band, the notice of a failed read, and the table with the lines around it. */
export interface ListScreenProps {
  title: string
  description: string
  /** How the read of the list stands: still waiting for the server, or why it failed (shown over the body). */
  load: { waiting: boolean; error: string | undefined }
  /** The list was read; until then only the band shows. */
  loaded: boolean
  /** The list was read and holds nothing. */
  isEmpty: boolean
  empty: ListEmpty
  /** The line over the table. */
  summary: string
  /** The line under the table. */
  foot: string
  /** The table. */
  children: ReactNode
}
