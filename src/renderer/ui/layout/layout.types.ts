import type { ReactNode } from 'react'

/** One term and its value; `mono` sets addresses and versions in the monospace face. */
export interface Detail {
  term: string
  value: ReactNode
  mono?: boolean
}
