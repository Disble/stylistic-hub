/**
 * One row of the Metrics preview as the mockup writes it: the figures, and how each moved against the period before
 * (a percentage, or `null` for a row that did not exist then; the share accepted moves in points).
 */
export type MetricsSample = [
  key: string | null,
  calls: number,
  callsChange: number | null,
  tokensK: number,
  tokensChange: number | null,
  cost: number,
  costChange: number | null,
  suggestions: number,
  acceptedPercent: number,
  acceptedPoints: number
]
