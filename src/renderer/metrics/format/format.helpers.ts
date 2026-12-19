import { COUNT_FORMAT } from './format.constants'

/** A token count as the mockups write it: `412`, `358K`, `5.4M`. */
export function formatTokens(tokens: number): string {
  if (tokens < 1000) return String(tokens)
  const thousands = Math.round(tokens / 1000)
  return thousands >= 1000 ? `${(tokens / 1_000_000).toFixed(1)}M` : `${thousands}K`
}

/** A cost in dollars, with cents: `$0.21`. */
export function formatCost(cost: number): string {
  return `$${cost.toFixed(2)}`
}

/** A whole number with its thousands grouped: `12,345`. */
export function formatCount(count: number): string {
  return COUNT_FORMAT.format(count)
}

/** How a figure moved against the period before: `+9%`, `-4%`, `same`, or `New` when there was nothing before. */
export function formatChange(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? 'same' : 'New'
  const percent = Math.round(((current - previous) / previous) * 100)
  if (percent === 0) return 'same'
  return `${percent > 0 ? '+' : '-'}${Math.abs(percent)}%`
}

/** How a share moved against the period before, in percentage points: `+3 pts`, `-1 pt`, or `same`. */
export function formatPointsChange(current: number, previous: number): string {
  const points = Math.round(current - previous)
  if (points === 0) return 'same'
  return `${points > 0 ? '+' : '-'}${Math.abs(points)} ${Math.abs(points) === 1 ? 'pt' : 'pts'}`
}

/** The UTC day of an instant, as the mockups write it: `Dec 2`. */
export function formatDay(instant: string): string {
  return new Date(instant).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/** The day of an instant on this computer's clock, as the mockups write it: `Dec 2`. */
export function formatLocalDay(instant: string): string {
  return new Date(instant).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** A duration given in milliseconds, as the analysis detail writes it: `0.4 s`, `58 s`, `2 min 5 s`. */
export function formatDuration(milliseconds: number): string {
  const seconds = milliseconds / 1000
  if (seconds < 1) return `${seconds.toFixed(1)} s`
  if (seconds >= 60) return `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`
  return `${Math.round(seconds)} s`
}

/** The local day and 24-hour time of an instant, as the Explore lists write when something started: `Dec 17, 19:09`. */
export function formatMoment(instant: string): string {
  return new Date(instant).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  })
}

/** A token count of one analysis or request: like `formatTokens`, but with one decimal under 100K (`41.8K`). */
export function formatRowTokens(tokens: number): string {
  if (tokens >= 1000 && tokens < 100_000) return `${(tokens / 1000).toFixed(1)}K`
  return formatTokens(tokens)
}

/** A token count in the analysis detail, where the mockup writes every count under 100K in thousands (`0.7K`, `4.1K`) and a zero as `0`. */
export function formatStepTokens(tokens: number): string {
  if (tokens > 0 && tokens < 1000) return `${(tokens / 1000).toFixed(1)}K`
  return formatRowTokens(tokens)
}
