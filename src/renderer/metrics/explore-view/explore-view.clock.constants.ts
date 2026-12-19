import { periodRange } from '../period'

/** The clock the tests read: 18 December 2026, 15:30 UTC, which is a different day on some computers. */
export const NOW = new Date('2026-12-18T15:30:00Z')

/** The range the last 30 days cover at `NOW`, in the days of the computer the tests run on. */
export const THIRTY_DAYS = periodRange('30 days', NOW) as { from: string; to: string }
/** The range the last 7 days cover at `NOW`. */
export const SEVEN_DAYS = periodRange('7 days', NOW) as { from: string; to: string }
