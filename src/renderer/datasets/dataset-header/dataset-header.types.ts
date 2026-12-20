import type { ReactNode } from 'react'

/** One step of the breadcrumb: a link back, or the place the author is when it has no `onOpen`. */
interface Crumb {
  label: string
  onOpen?: () => void
}

/** What the band over a datasets screen shows. */
export interface DatasetHeaderProps {
  crumbs: Crumb[]
  title: string
  description: string
  /** Something at the band's right, under the agent's pill: the screen's one action. */
  action?: ReactNode
}
