import type { ReactNode } from 'react'
import type { Detail } from '../layout'

/** What a component card shows: its identity, state badge, facts, notes and actions. */
export interface ComponentCardProps {
  title: string
  caption?: string
  /** The component's icon (`ComponentIcon`). */
  icon: ReactNode
  badge?: ReactNode
  details: Detail[]
  /** What the card has to say between its facts and its actions: notices, a history. */
  children?: ReactNode
  action?: ReactNode
}
