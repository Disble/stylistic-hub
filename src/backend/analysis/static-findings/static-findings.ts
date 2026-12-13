import { withoutOverlaps } from './static-findings.helpers'
import type { StaticCheckFinding, StaticChecks } from './static-findings.types'

/**
 * The part's step-1 findings: LanguageTool's, then the echoes when their group is on. A finding
 * that shares a character with an earlier one is dropped, so LanguageTool has priority; the rest
 * are sorted by position and numbered `s1`, `s2`, ... in that order. Without checks there are none.
 */
export async function runStaticCheck(
  text: string,
  checks: StaticChecks | undefined
): Promise<StaticCheckFinding[]> {
  if (!checks) return []
  const { echoes } = await checks.groups()
  const found = await checks.languageTool.check(text)
  const echoed = echoes ? await checks.echoes.check(text) : []
  return withoutOverlaps(text.length, [...found, ...echoed]).map((finding, index) => ({
    ...finding,
    id: `s${index + 1}`
  }))
}
