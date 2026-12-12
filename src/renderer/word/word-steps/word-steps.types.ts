import type { ReactNode } from 'react'

/** One setup step: what it does, and whether it is done. */
export interface WordStep {
  title: string
  done: boolean
  body: ReactNode
}
