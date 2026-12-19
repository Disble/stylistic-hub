import type { Period } from './period.types'

/** The period buttons in the mockup's order. */
export const PERIODS: Period[] = ['7 days', '30 days', 'All', 'Custom']

/** The period the screen opens on. */
export const DEFAULT_PERIOD: Period = '30 days'

/** How many days each bounded period covers, today included. */
export const PERIOD_DAYS: Partial<Record<Period, number>> = { '7 days': 7, '30 days': 30 }

/** Milliseconds in a day; the API counts days in UTC. */
export const DAY_MS = 86_400_000
