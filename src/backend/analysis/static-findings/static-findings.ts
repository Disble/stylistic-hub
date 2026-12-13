import type { WorkflowSuggestion } from '../schemas'
import { CLICHE_RULE } from './static-findings.constants'
import { contextOf } from './static-findings.helpers'
import type { StaticCheckFinding, StaticChecks } from './static-findings.types'

/**
 * The part's step-1 findings: LanguageTool's when spelling is on, the echoes and cacophonies when style
 * habits are on, and the worn-out phrases when overused phrases are on, sorted by position and numbered `s1`, `s2`, ... in that order. Without checks there are none. Overlapping
 * findings are left to `placeable`, which places at most one suggestion per stretch of text.
 */
export async function runStaticCheck(
  text: string,
  checks: StaticChecks | undefined
): Promise<StaticCheckFinding[]> {
  if (!checks) return []
  const { spelling, styleHabits, overusedPhrases } = await checks.groups()
  const found = spelling ? await checks.languageTool.check(text) : []
  const styled =
    styleHabits || overusedPhrases
      ? (await checks.echoes.check(text)).filter((finding) =>
          finding.rule === CLICHE_RULE ? overusedPhrases : styleHabits
        )
      : []
  return [...found, ...styled]
    .sort((a, b) => a.start - b.start)
    .map((finding, index) => ({
      ...finding,
      id: `s${index + 1}`
    }))
}

/**
 * The suggestions for the findings the model passed through, in the shape of its own, so that
 * `placeable` places them. The place comes from the finding and the replacement is its first one:
 * the model never types offsets. Unknown ids and findings without a usable replacement or context
 * give nothing. List them after the model's suggestions: `placeable` keeps the earlier of two that
 * overlap, which also drops a finding passed twice.
 */
export function passThroughSuggestions(
  text: string,
  findings: readonly StaticCheckFinding[],
  ids: readonly string[] | undefined
): WorkflowSuggestion[] {
  const suggestions: WorkflowSuggestion[] = []
  for (const id of ids ?? []) {
    const finding = findings.find((candidate) => candidate.id === id)
    const replacement = finding?.replacements[0]
    if (!finding || replacement === undefined) continue
    const context = contextOf(text, finding)
    if (!context) continue
    suggestions.push({
      type: 'track-change',
      context,
      anchor: finding.text,
      suggestedText: replacement,
      justification: finding.message,
      category: finding.category,
      severity: 'medium'
    })
  }
  return suggestions
}
