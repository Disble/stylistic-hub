/** The periods the Metrics screen offers, as the buttons are labelled. */
export type Period = '7 days' | '30 days' | 'All' | 'Custom'

/** A period as the hub's API takes it: ISO 8601 instants, each one left out is no bound. */
export interface PeriodRange {
  /** Start of the period, included. */
  from?: string
  /** End of the period, not included. */
  to?: string
}

/** The first and last day (`YYYY-MM-DD`, the last one included) of a Custom period; empty until typed. */
export interface CustomDays {
  from: string
  to: string
}
