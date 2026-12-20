import type { ReactNode } from 'react'

/** The facts of a card: each a name and its value. */
export interface FactListProps {
  facts: [name: string, value: ReactNode][]
  /** The space between two facts in pixels; the mockups use 10 for a suggestion and 8 for figures. */
  gap?: number
}

/** A value set in semibold. */
export interface StrongProps {
  children: string
}
