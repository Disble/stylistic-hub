import { NO_SHARE } from './author-charts.constants'

/** A share as the screens write it: `71%`, or a dash where nothing was reviewed. */
export function percent(share: number | null): string {
  return share === null ? NO_SHARE : `${Math.round(share * 100)}%`
}

/** What a caption adds about the period before: ` · 66% in the 30 days before`, or nothing without one. */
export function versus(previous: string | null, against: string | undefined): string {
  return previous === null || against === undefined ? '' : ` · ${previous} in the ${against}`
}
