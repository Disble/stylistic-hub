import type { ReactNode } from 'react'

/** How a box of steps looks: the tinted main part, the dashed background part, the warm on-request part, or a group the hub does not know. */
type GroupVariant = 'analysis' | 'learning' | 'request' | 'other'

/** A titled box around the steps of one group. */
export interface GroupBoxProps {
  variant: GroupVariant
  title: string
  caption?: string | undefined
  children: ReactNode
}
