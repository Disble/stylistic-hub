import type { ObservabilityTotals } from '../../../shared/bridge'
import { formatCost, formatTokens } from '../format'
import type { Measure } from '../metrics-chart'

/** Every token of a period, whatever kind. */
function allTokens(totals: ObservabilityTotals): number {
  return totals.inputTokens + totals.outputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
}

/** The line under the chart's title: the period's total, and the period before's when there is one. */
export function totalsLine(
  measure: Measure,
  totals: ObservabilityTotals,
  previous: ObservabilityTotals | undefined,
  against: string | undefined
): string {
  const write = (figures: ObservabilityTotals) =>
    measure === 'cost' ? formatCost(figures.cost) : formatTokens(allTokens(figures))
  const current = `${write(totals)}${measure === 'cost' ? '' : ' tokens'} in this period`
  return previous && against ? `${current} · ${write(previous)} in the ${against}` : current
}
