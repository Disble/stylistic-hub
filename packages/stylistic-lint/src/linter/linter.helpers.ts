import type { Finding } from '../finding/index.js'

/**
 * Keeps findings in priority order and drops any that shares a character with one already kept.
 * Linear in the text's length: a whole novel can give tens of thousands of findings.
 */
export function withoutOverlaps(length: number, findings: readonly Finding[]): Finding[] {
  const taken = new Uint8Array(length)
  const kept: Finding[] = []
  for (const finding of findings) {
    let free = true
    for (let k = finding.start; k < finding.end && free; k += 1) if (taken[k]) free = false
    if (!free) continue
    taken.fill(1, finding.start, finding.end)
    kept.push(finding)
  }
  // Kept findings are non-empty and never overlap, so no two share a start: sorting by start is total.
  return kept.sort((a, b) => a.start - b.start)
}
