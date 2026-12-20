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
  /** What the screen is for: a sentence, or a line that holds more than text, such as the state of an experiment. */
  description: ReactNode
  /** Something at the band's right, under the agent's pill: the screen's one action. */
  action?: ReactNode
}
