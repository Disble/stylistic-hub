import type { StaticFinding } from '../../ports/static-checker'

/**
 * Keeps findings in priority order and drops any that shares a character with one already kept,
 * then sorts them by start. It mirrors `withoutOverlaps` of the `stylistic-lint` package, which is
 * not exported; unlike it, it also drops a finding that is empty or lies outside the text, which
 * no placement can use.
 */
export function withoutOverlaps<T extends StaticFinding>(length: number, findings: readonly T[]): T[] {
  const taken = new Uint8Array(length)
  const kept: T[] = []
  for (const finding of findings) {
    if (finding.start < 0 || finding.end > length || finding.start >= finding.end) continue
    if (taken.subarray(finding.start, finding.end).includes(1)) continue
    taken.fill(1, finding.start, finding.end)
    kept.push(finding)
  }
  // Kept findings never overlap and are not empty, so no two share a start.
  return kept.sort((a, b) => a.start - b.start)
}
