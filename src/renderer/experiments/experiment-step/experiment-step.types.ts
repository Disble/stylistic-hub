import type { ReactNode } from 'react'

/** Where a step of an experiment is: readable before closing, finished, the one the author is at, or not reached. */
export type StepStatus = 'available' | 'done' | 'current' | 'pending'

/** What one step of the experiment page needs. */
export interface ExperimentStepProps {
  /** 1 to 3: the number in its circle and before its title. */
  number: number
  title: string
  status: StepStatus
  /** The last step has no line below its circle and no space under its card. */
  last?: boolean
  children: ReactNode
}
