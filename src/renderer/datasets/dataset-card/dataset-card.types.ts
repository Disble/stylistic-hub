import type { ReactNode } from 'react'

/** A title and the line under it. */
export interface CardHeadingProps {
  title: string
  subtitle?: string | undefined
}

/** What a card of the datasets screens holds: a title, what is under it, something at its right, and its content. */
export interface DatasetCardProps {
  /** Names the card for assistive technology. */
  label: string
  title: string
  subtitle?: string | undefined
  /** Small text at the right of the title. */
  note?: ReactNode
  className?: string
  children: ReactNode
}
